package ar.com.slotly.dashboard;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import ar.com.slotly.dashboard.Dashboard.ClientesDelPeriodo;
import ar.com.slotly.dashboard.Dashboard.Comparacion;
import ar.com.slotly.dashboard.Dashboard.HoraDemandada;
import ar.com.slotly.dashboard.Dashboard.PuntoDelGrafico;
import ar.com.slotly.dashboard.Dashboard.RendimientoProfesional;
import ar.com.slotly.dashboard.Dashboard.ServicioDelRanking;
import ar.com.slotly.dashboard.Dashboard.SinMarcar;
import ar.com.slotly.dashboard.Dashboard.Totales;
import ar.com.slotly.dashboard.Dashboard.TurnoSinMarcar;
import ar.com.slotly.error.SlotlyException;
import ar.com.slotly.local.Local;

// Las cuentas del Dashboard Pro. Suma y agrupa Postgres: acá llegan solo los resultados, nunca los turnos.
// Cada consulta filtra por local y arma "turnos" con una fila por turno y su total ya sumado. Unir directo con
// turno_servicio repetiría el turno por cada servicio y contaría de más.
@Service
class DashboardService {

    // Con más días que estos, el gráfico va por semana: las barras de un día no se distinguirían.
    static final int MAXIMO_POR_DIA = 62;

    // Cuántos turnos sin marcar se listan. Al marcarlos van entrando los que siguen.
    static final int MAXIMO_SIN_MARCAR = 50;

    // Los turnos de clientes del local en un rango. Tres parámetros: local, desde y hasta (sin incluir).
    private static final String TURNOS = """
            WITH turnos AS (
                SELECT t.id, t.estado, t.inicio, t.fin, t.cliente_id, t.profesional_id, t.comision_pct,
                       (SELECT coalesce(sum(ts.precio), 0) FROM turno_servicio ts WHERE ts.turno_id = t.id) AS total
                FROM turno t
                WHERE t.local_id = ? AND t.tipo <> 'bloqueo' AND t.inicio >= ? AND t.inicio < ?
                  AND t.estado IN ('confirmado', 'completado', 'ausente', 'cancelado')
            )
            """;

    private final JdbcTemplate jdbc;
    private final Clock reloj;

    DashboardService(JdbcTemplate jdbc, Clock reloj) {
        this.jdbc = jdbc;
        this.reloj = reloj;
    }

    // REPEATABLE_READ: todas las consultas ven la misma foto de la base. Si entra un turno en el medio, las tarjetas y
    // la tabla igual coinciden.
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    Dashboard calcular(Local local, String tipo, LocalDate desde, LocalDate hasta) {
        ZoneId zona = ZoneId.of(local.getZonaHoraria());
        Instant ahora = reloj.instant();
        LocalDate hoy = LocalDate.ofInstant(ahora, zona);
        Periodo periodo = Periodo.de(tipo, desde, hasta, hoy);
        UUID id = local.getId();

        Totales totales = totales(id, ahora, inicioDe(periodo.desde(), zona), finDe(periodo.hasta(), zona));
        String agrupacion = periodo.dias() > MAXIMO_POR_DIA ? "semana" : "dia";
        return new Dashboard(hoy, periodo.desde(), periodo.hasta(), totales, comparacion(id, zona, ahora, hoy, periodo, totales),
                clientes(id, zona, periodo), agrupacion, grafico(id, zona, periodo, agrupacion), servicios(id, zona, periodo),
                profesionales(id, zona, periodo), demanda(id, zona, periodo), sinMarcar(id, zona, ahora));
    }

    // Cambia la comisión de un profesional; null la deja sin definir. Los turnos completados mientras no tenía se quedan
    // con esta, la primera que se define: los próximos cambios ya no los tocan (HU-49 CA3).
    @Transactional
    void guardarComision(Local local, UUID profesional, BigDecimal porcentaje) {
        if (jdbc.update("UPDATE profesional SET comision_pct = ? WHERE id = ? AND local_id = ?", porcentaje, profesional,
                local.getId()) == 0) {
            throw new SlotlyException(HttpStatus.NOT_FOUND, "PROFESIONAL_NO_ENCONTRADO", "No existe ese profesional.");
        }
        if (porcentaje != null) {
            jdbc.update("""
                    UPDATE turno SET comision_pct = ?
                    WHERE local_id = ? AND profesional_id = ? AND estado = 'completado' AND comision_pct IS NULL
                    """, porcentaje, local.getId(), profesional);
        }
    }

    private Totales totales(UUID local, Instant ahora, Timestamp desde, Timestamp hasta) {
        return jdbc.queryForObject(TURNOS + """
                SELECT coalesce(sum(total) FILTER (WHERE estado = 'completado'), 0) AS completado,
                       coalesce(sum(total) FILTER (WHERE estado = 'confirmado'), 0) AS por_cobrar,
                       coalesce(sum(total) FILTER (WHERE estado = 'ausente'), 0) AS perdido,
                       count(*) FILTER (WHERE estado <> 'cancelado') AS turnos,
                       count(*) FILTER (WHERE estado = 'completado') AS completados,
                       count(*) FILTER (WHERE estado = 'ausente') AS ausentes,
                       count(*) FILTER (WHERE estado = 'confirmado' AND fin <= ?) AS sin_marcar,
                       count(*) FILTER (WHERE estado = 'cancelado' AND NOT EXISTS (
                           SELECT 1 FROM turno nuevo WHERE nuevo.reprogramado_de_id = turnos.id)) AS cancelados
                FROM turnos
                """, (fila, n) -> Totales.de(fila.getLong("completado"), fila.getLong("por_cobrar"), fila.getLong("perdido"),
                fila.getInt("turnos"), fila.getInt("completados"), fila.getInt("ausentes"), fila.getInt("sin_marcar"),
                fila.getInt("cancelados")),
                local, desde, hasta, Timestamp.from(ahora));
    }

    private Comparacion comparacion(UUID local, ZoneId zona, Instant ahora, LocalDate hoy, Periodo periodo, Totales totales) {
        if (periodo.anterior() == null) {
            return null;
        }
        Periodo.Rango anterior = periodo.anterior();
        Timestamp desdeAnterior = inicioDe(anterior.desde(), zona);
        // Si el período ya terminó, su parte transcurrida es el período entero: no hace falta otra consulta.
        if (!periodo.comparable().hasta().equals(hoy)) {
            return new Comparacion(anterior.desde(), anterior.hasta(), false, totales,
                    totales(local, ahora, desdeAnterior, finDe(anterior.hasta(), zona)));
        }
        // En curso: hoy va por la mitad, así que el último día del anterior se corta a la misma hora.
        Timestamp mismaHora = Timestamp.from(anterior.hasta().atTime(LocalTime.ofInstant(ahora, zona)).atZone(zona).toInstant());
        return new Comparacion(anterior.desde(), anterior.hasta(), true,
                totales(local, ahora, inicioDe(periodo.desde(), zona), Timestamp.from(ahora)),
                totales(local, ahora, desdeAnterior, mismaHora));
    }

    // Nuevo: su primer turno en el local (sin contar cancelados ni faltas) cae en el período.
    private ClientesDelPeriodo clientes(UUID local, ZoneId zona, Periodo periodo) {
        return jdbc.queryForObject(TURNOS + """
                , clientes AS (
                    SELECT DISTINCT t.cliente_id FROM turnos t JOIN cliente c ON c.id = t.cliente_id
                    WHERE c.telefono IS NOT NULL AND t.estado IN ('confirmado', 'completado')
                ), con_historia AS (
                    SELECT EXISTS (SELECT 1 FROM turno antes
                                   WHERE antes.cliente_id = clientes.cliente_id AND antes.inicio < ?
                                     AND antes.estado IN ('confirmado', 'completado')) AS ya_venia
                    FROM clientes
                )
                SELECT count(*) FILTER (WHERE NOT ya_venia) AS nuevos, count(*) FILTER (WHERE ya_venia) AS recurrentes
                FROM con_historia
                """, (fila, n) -> new ClientesDelPeriodo(fila.getInt("nuevos"), fila.getInt("recurrentes")),
                local, inicioDe(periodo.desde(), zona), finDe(periodo.hasta(), zona), inicioDe(periodo.desde(), zona));
    }

    // Un punto por día (o por semana, de lunes a domingo), también los que no tuvieron turnos. La primera semana
    // arranca en el primer día del rango, aunque no sea lunes.
    private List<PuntoDelGrafico> grafico(UUID local, ZoneId zona, Periodo periodo, String agrupacion) {
        String unidad = agrupacion.equals("semana") ? "week" : "day";
        return jdbc.query(TURNOS + """
                , puntos AS (
                    SELECT DISTINCT date_trunc(?, d)::date AS punto
                    FROM generate_series(?::timestamp, ?::timestamp, interval '1 day') d
                ), sumas AS (
                    SELECT date_trunc(?, inicio AT TIME ZONE ?)::date AS punto, count(*) AS turnos,
                           coalesce(sum(total) FILTER (WHERE estado = 'completado'), 0) AS completado,
                           coalesce(sum(total) FILTER (WHERE estado = 'confirmado'), 0) AS pendiente
                    FROM turnos WHERE estado <> 'cancelado' GROUP BY 1
                )
                SELECT greatest(p.punto, ?::date) AS dia, coalesce(s.turnos, 0) AS turnos,
                       coalesce(s.completado, 0) AS completado, coalesce(s.pendiente, 0) AS pendiente
                FROM puntos p LEFT JOIN sumas s ON s.punto = p.punto
                ORDER BY p.punto
                """, (fila, n) -> new PuntoDelGrafico(fila.getObject("dia", LocalDate.class), fila.getInt("turnos"),
                fila.getLong("completado"), fila.getLong("pendiente")),
                local, inicioDe(periodo.desde(), zona), finDe(periodo.hasta(), zona),
                unidad, periodo.desde().toString(), periodo.hasta().toString(), unidad, zona.getId(),
                periodo.desde().toString());
    }

    // Los 5 más pedidos. Un turno con corte y barba suma uno a cada servicio.
    private List<ServicioDelRanking> servicios(UUID local, ZoneId zona, Periodo periodo) {
        return jdbc.query(TURNOS + """
                SELECT s.id, s.nombre, count(*) AS cantidad,
                       coalesce(sum(ts.precio) FILTER (WHERE t.estado = 'completado'), 0) AS facturado
                FROM turnos t
                JOIN turno_servicio ts ON ts.turno_id = t.id
                JOIN servicio s ON s.id = ts.servicio_id
                WHERE t.estado <> 'cancelado'
                GROUP BY s.id, s.nombre
                ORDER BY cantidad DESC, facturado DESC, s.nombre
                LIMIT 5
                """, (fila, n) -> new ServicioDelRanking(fila.getObject("id", UUID.class), fila.getString("nombre"),
                fila.getInt("cantidad"), fila.getLong("facturado")),
                local, inicioDe(periodo.desde(), zona), finDe(periodo.hasta(), zona));
    }

    // Los profesionales activos (aunque no hayan tenido turnos) y los dados de baja que sí tuvieron en el período.
    private List<RendimientoProfesional> profesionales(UUID local, ZoneId zona, Periodo periodo) {
        return jdbc.query(TURNOS + """
                SELECT p.id, p.nombre, p.activo, p.comision_pct, count(t.id) AS turnos,
                       count(*) FILTER (WHERE t.estado = 'completado') AS realizados,
                       count(*) FILTER (WHERE t.estado = 'ausente') AS ausentes,
                       coalesce(sum(t.total) FILTER (WHERE t.estado = 'completado'), 0) AS facturado,
                       round(sum(t.total * coalesce(t.comision_pct, p.comision_pct) / 100)
                             FILTER (WHERE t.estado = 'completado')) AS comision
                FROM profesional p LEFT JOIN turnos t ON t.profesional_id = p.id AND t.estado <> 'cancelado'
                WHERE p.local_id = ?
                GROUP BY p.id
                HAVING p.activo OR count(t.id) > 0
                ORDER BY facturado DESC, p.orden, p.nombre
                """, (fila, n) -> {
                    BigDecimal comision = fila.getBigDecimal("comision");
                    return new RendimientoProfesional(fila.getObject("id", UUID.class), fila.getString("nombre"),
                            fila.getBoolean("activo"), fila.getInt("turnos"), fila.getInt("realizados"),
                            fila.getInt("ausentes"), fila.getLong("facturado"), fila.getBigDecimal("comision_pct"),
                            comision == null ? null : comision.longValueExact());
                }, local, inicioDe(periodo.desde(), zona), finDe(periodo.hasta(), zona), local);
    }

    private List<HoraDemandada> demanda(UUID local, ZoneId zona, Periodo periodo) {
        return jdbc.query(TURNOS + """
                , en_hora_del_local AS (
                    SELECT inicio AT TIME ZONE ? AS momento FROM turnos WHERE estado <> 'cancelado'
                )
                SELECT extract(isodow FROM momento)::int AS dia, extract(hour FROM momento)::int AS hora, count(*) AS turnos
                FROM en_hora_del_local GROUP BY 1, 2 ORDER BY 1, 2
                """, (fila, n) -> new HoraDemandada(fila.getInt("dia"), fila.getInt("hora"), fila.getInt("turnos")),
                local, inicioDe(periodo.desde(), zona), finDe(periodo.hasta(), zona), zona.getId());
    }

    // De cualquier fecha, los más recientes primero: son los que mejor se recuerdan.
    private SinMarcar sinMarcar(UUID local, ZoneId zona, Instant ahora) {
        String pendientes = " FROM turno t WHERE t.local_id = ? AND t.tipo <> 'bloqueo' AND t.estado = 'confirmado' AND t.fin <= ? ";
        Timestamp hasta = Timestamp.from(ahora);
        Integer total = jdbc.queryForObject("SELECT count(*)" + pendientes, Integer.class, local, hasta);
        List<TurnoSinMarcar> turnos = jdbc.query("""
                SELECT t.id, t.inicio, (SELECT c.nombre FROM cliente c WHERE c.id = t.cliente_id) AS cliente,
                       (SELECT p.nombre FROM profesional p WHERE p.id = t.profesional_id) AS profesional,
                       ARRAY(SELECT s.nombre FROM turno_servicio ts JOIN servicio s ON s.id = ts.servicio_id
                             WHERE ts.turno_id = t.id ORDER BY s.orden, s.nombre) AS servicios,
                       (SELECT coalesce(sum(ts.precio), 0) FROM turno_servicio ts WHERE ts.turno_id = t.id) AS total
                """ + pendientes + "ORDER BY t.inicio DESC, t.id LIMIT " + MAXIMO_SIN_MARCAR,
                (fila, n) -> new TurnoSinMarcar(fila.getObject("id", UUID.class),
                        LocalDateTime.ofInstant(fila.getTimestamp("inicio").toInstant(), zona), fila.getString("cliente"),
                        fila.getString("profesional"), Arrays.asList((String[]) fila.getArray("servicios").getArray()),
                        fila.getLong("total")),
                local, hasta);
        return new SinMarcar(total == null ? 0 : total, turnos);
    }

    private static Timestamp inicioDe(LocalDate dia, ZoneId zona) {
        return Timestamp.from(dia.atStartOfDay(zona).toInstant());
    }

    // El primer instante del día siguiente: el rango se compara con "menor que".
    private static Timestamp finDe(LocalDate dia, ZoneId zona) {
        return inicioDe(dia.plusDays(1), zona);
    }
}
