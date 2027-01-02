package ar.com.slotly.panel;

import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.annotation.JsonFormat;

import io.swagger.v3.oas.annotations.media.Schema;

import ar.com.slotly.error.SlotlyException;
import ar.com.slotly.local.Local;
import ar.com.slotly.profesional.Horario;
import ar.com.slotly.profesional.HorarioRepository;
import ar.com.slotly.profesional.Profesional;
import ar.com.slotly.profesional.ProfesionalRepository;
import ar.com.slotly.usuario.UsuarioSesion;

// La agenda del panel (HU-17 y HU-18): turnos, bloqueos y horario de trabajo de uno o varios profesionales,
// del día o de la semana. Todo en hora del local: el front no convierte zonas.
@Service
class AgendaService {

    static final String TODOS = "todos";

    private final JdbcTemplate jdbc;
    private final ProfesionalRepository profesionales;
    private final HorarioRepository horarios;
    private final TurnosSinMarcar sinMarcar;
    private final Clock reloj;

    AgendaService(JdbcTemplate jdbc, ProfesionalRepository profesionales, HorarioRepository horarios,
            TurnosSinMarcar sinMarcar, Clock reloj) {
        this.jdbc = jdbc;
        this.profesionales = profesionales;
        this.horarios = horarios;
        this.sinMarcar = sinMarcar;
        this.reloj = reloj;
    }

    record ProfesionalDeAgenda(UUID id, String nombre) {
    }

    // Una franja del horario de trabajo ese día. Entre dos franjas hay una pausa (HU-17 CA5).
    record FranjaDeAgenda(UUID profesionalId, LocalDate fecha,
            @JsonFormat(pattern = "HH:mm") @Schema(type = "string", example = "10:00") LocalTime desde,
            @JsonFormat(pattern = "HH:mm") @Schema(type = "string", example = "13:00") LocalTime hasta) {
    }

    // Un turno o un bloqueo. inicio y fin en hora del local; un bloqueo puede abarcar varios días.
    record TurnoDeAgenda(UUID id, UUID profesionalId, String tipo, String estado,
            @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm") @Schema(type = "string", example = "2026-11-17T10:00") LocalDateTime inicio,
            @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm") @Schema(type = "string", example = "2026-11-17T10:45") LocalDateTime fin,
            @Schema(types = {"string", "null"}) String clienteNombre,
            @Schema(types = {"string", "null"}) String clienteTelefono,
            List<String> servicios,
            @Schema(types = {"string", "null"}) String formaPago,
            @Schema(types = {"string", "null"}) String nota,
            @Schema(types = {"string", "null"}) String motivo,
            // Si ya empezó: recién ahí se puede marcar si vino (HU-30 CA2).
            boolean yaEmpezo,
            // Si ya se marcó y la marca todavía se puede cambiar (HU-30 CA3).
            boolean corregible,
            // HU-39: los mensajes al cliente y cómo van (los descartados no: nunca se iban a mandar).
            List<MensajeDelTurno> mensajes) {
    }

    // tipo: confirmacion, recordatorio o resena. estado: pendiente, enviado o fallido.
    record MensajeDelTurno(String tipo, String estado) {
    }

    // ahora: la hora del local, para la línea de la grilla (HU-59 CA2). hoy: el día de hoy en la zona del local. El front
    // no los calcula con el reloj del navegador.
    // desde y hasta: el primer y el último día pedidos.
    record Agenda(
            @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm") @Schema(type = "string", example = "2026-11-17T11:25") LocalDateTime ahora,
            LocalDate hoy, LocalDate desde, LocalDate hasta, List<ProfesionalDeAgenda> profesionales,
            List<FranjaDeAgenda> franjas, List<TurnoDeAgenda> turnos) {
    }

    Agenda ver(Local local, UsuarioSesion usuario, LocalDate desde, int dias, String profesionalPedido) {
        if (dias != 1 && dias != 7) {
            throw new SlotlyException(HttpStatus.BAD_REQUEST, "VALIDACION", "La agenda se pide de 1 o de 7 días.");
        }
        List<Profesional> quienes = deQuien(local, usuario, profesionalPedido);
        List<UUID> ids = quienes.stream().map(Profesional::getId).toList();
        ZoneId zona = ZoneId.of(local.getZonaHoraria());
        LocalDateTime ahora = LocalDateTime.ofInstant(reloj.instant(), zona);
        LocalDate hoy = ahora.toLocalDate();
        if (desde == null) {
            desde = hoy;
        }
        LocalDate hasta = desde.plusDays(dias - 1);

        return new Agenda(ahora, hoy, desde, hasta,
                quienes.stream().map(p -> new ProfesionalDeAgenda(p.getId(), p.getNombre())).toList(),
                franjas(local, ids, desde, dias),
                turnos(local, ids, zona, desde.atStartOfDay(zona).toInstant(), hasta.plusDays(1).atStartOfDay(zona).toInstant()));
    }

    // HU-59 CA4: los turnos sin marcar, con cualquier plan. El admin ve los de todo el local; un profesional, los suyos.
    TurnosSinMarcar.SinMarcar sinMarcar(Local local, UsuarioSesion usuario) {
        return sinMarcar.buscar(local, usuario.esAdmin() ? null : usuario.profesionalId(), reloj.instant());
    }

    // De quién es la agenda que se pide. Un profesional ve solo la suya (HU-17 CA3). El admin ve la de todos o la
    // de uno, siempre de su local: un profesional de otro local "no existe" (HU-18 CA1 y CA2).
    private List<Profesional> deQuien(Local local, UsuarioSesion usuario, String pedido) {
        if (!usuario.esAdmin()) {
            if (pedido != null && !pedido.equals(usuario.profesionalId().toString())) {
                throw new SlotlyException(HttpStatus.FORBIDDEN, "SIN_PERMISO", "Solo podés ver tu agenda.");
            }
            return List.of(buscar(local, usuario.profesionalId()));
        }
        if (pedido == null || pedido.equals(TODOS)) {
            return profesionales.paraLaAgenda(local.getId(), reloj.instant());
        }
        UUID id;
        try {
            id = UUID.fromString(pedido);
        } catch (IllegalArgumentException e) {
            throw noEncontrado();
        }
        return List.of(buscar(local, id));
    }

    private Profesional buscar(Local local, UUID id) {
        return profesionales.findById(id)
                .filter(p -> p.getLocalId().equals(local.getId()))
                .orElseThrow(AgendaService::noEncontrado);
    }

    private static SlotlyException noEncontrado() {
        return new SlotlyException(HttpStatus.NOT_FOUND, "PROFESIONAL_NO_ENCONTRADO", "No existe ese profesional.");
    }

    // El horario semanal llevado a cada día pedido (dia_semana: 0 domingo a 6 sábado).
    private List<FranjaDeAgenda> franjas(Local local, List<UUID> ids, LocalDate desde, int dias) {
        if (ids.isEmpty()) {
            return List.of();
        }
        List<Horario> semanal = horarios.findByLocalIdAndProfesionalIdIn(local.getId(), ids);
        List<FranjaDeAgenda> franjas = new ArrayList<>();
        for (int i = 0; i < dias; i++) {
            LocalDate fecha = desde.plusDays(i);
            int diaSemana = fecha.getDayOfWeek().getValue() % 7;
            semanal.stream()
                    .filter(h -> h.getDiaSemana() == diaSemana)
                    .map(h -> new FranjaDeAgenda(h.getProfesionalId(), fecha, h.getHoraInicio(), h.getHoraFin()))
                    .forEach(franjas::add);
        }
        franjas.sort(Comparator.comparing(FranjaDeAgenda::fecha).thenComparing(FranjaDeAgenda::desde));
        return franjas;
    }

    // Turnos y bloqueos que se cruzan con el rango, con su cliente y sus servicios, ordenados por hora (HU-17 CA1).
    // No se muestran los apartados (una reserva a medio hacer), los vencidos ni los cancelados: ese horario está libre.
    private List<TurnoDeAgenda> turnos(Local local, List<UUID> ids, ZoneId zona, Instant desde, Instant hasta) {
        if (ids.isEmpty()) {
            return List.of();
        }
        return jdbc.query("""
                SELECT t.id, t.profesional_id, t.tipo, t.estado, t.inicio, t.fin, t.forma_pago, t.nota, t.motivo, t.marcado_en,
                       c.nombre AS cliente_nombre, c.telefono AS cliente_telefono,
                       ARRAY(SELECT s.nombre FROM turno_servicio ts
                             JOIN servicio s ON s.local_id = ts.local_id AND s.id = ts.servicio_id
                             WHERE ts.turno_id = t.id ORDER BY s.orden, s.nombre) AS servicios,
                       ARRAY(SELECT m.tipo || ':' || m.estado FROM mensaje m
                             WHERE m.local_id = t.local_id AND m.turno_id = t.id AND m.estado <> 'descartado'
                             ORDER BY array_position(ARRAY['confirmacion', 'recordatorio', 'resena'], m.tipo)) AS mensajes
                FROM turno t
                LEFT JOIN cliente c ON c.local_id = t.local_id AND c.id = t.cliente_id
                WHERE t.local_id = ?
                  AND t.profesional_id = ANY (?)
                  AND t.estado IN ('confirmado', 'completado', 'ausente')
                  AND t.inicio < ?
                  AND t.fin > ?
                ORDER BY t.inicio, t.profesional_id
                """,
                (fila, n) -> turno(fila, zona, reloj.instant()),
                local.getId(), ids.toArray(UUID[]::new), Timestamp.from(hasta), Timestamp.from(desde));
    }

    // HU-30 CA3: el día del turno, o el día en que se marcó (uno viejo se puede marcar tarde), en hora del local.
    static boolean sePuedeCorregir(Instant inicio, Timestamp marcadoEn, ZoneId zona, Instant ahora) {
        LocalDate hoy = LocalDate.ofInstant(ahora, zona);
        return LocalDate.ofInstant(inicio, zona).equals(hoy)
                || marcadoEn != null && LocalDate.ofInstant(marcadoEn.toInstant(), zona).equals(hoy);
    }

    private static TurnoDeAgenda turno(ResultSet fila, ZoneId zona, Instant ahora) throws SQLException {
        Array servicios = fila.getArray("servicios");
        String estado = fila.getString("estado");
        Instant inicio = fila.getTimestamp("inicio").toInstant();
        boolean marcado = "completado".equals(estado) || "ausente".equals(estado);
        return new TurnoDeAgenda(
                fila.getObject("id", UUID.class),
                fila.getObject("profesional_id", UUID.class),
                fila.getString("tipo"),
                estado,
                LocalDateTime.ofInstant(inicio, zona),
                LocalDateTime.ofInstant(fila.getTimestamp("fin").toInstant(), zona),
                fila.getString("cliente_nombre"),
                fila.getString("cliente_telefono"),
                Arrays.asList((String[]) servicios.getArray()),
                fila.getString("forma_pago"),
                fila.getString("nota"),
                fila.getString("motivo"),
                !inicio.isAfter(ahora),
                marcado && sePuedeCorregir(inicio, fila.getTimestamp("marcado_en"), zona, ahora),
                Arrays.stream((String[]) fila.getArray("mensajes").getArray())
                        .map(m -> new MensajeDelTurno(m.substring(0, m.indexOf(':')), m.substring(m.indexOf(':') + 1)))
                        .toList());
    }
}
