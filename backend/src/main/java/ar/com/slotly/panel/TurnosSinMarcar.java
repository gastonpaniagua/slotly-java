package ar.com.slotly.panel;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.annotation.JsonFormat;

import io.swagger.v3.oas.annotations.media.Schema;

import ar.com.slotly.local.Local;

// Los turnos terminados que nadie marcó como "vino" o "no vino". Los usan la agenda (HU-59 CA4, con cualquier plan) y el
// dashboard del plan Pro: una sola consulta para que los dos digan lo mismo.
@Component
public class TurnosSinMarcar {

    // Cuántos se listan. Al marcarlos van entrando los que siguen.
    static final int MAXIMO = 50;

    private final JdbcTemplate jdbc;

    TurnosSinMarcar(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // De cualquier fecha: no dependen del período ni del día que se mira, para que uno del mes pasado no quede olvidado.
    // total los cuenta todos; turnos trae los más recientes.
    public record SinMarcar(int total, List<TurnoSinMarcar> turnos) {
    }

    // inicio en hora del local.
    public record TurnoSinMarcar(UUID id,
            @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm") @Schema(type = "string", example = "2026-11-17T10:00") LocalDateTime inicio,
            String clienteNombre, String profesionalNombre, List<String> servicios, long total) {
    }

    // profesional: de quién; null, los de todo el local. Los más recientes primero: son los que mejor se recuerdan.
    public SinMarcar buscar(Local local, UUID profesional, Instant ahora) {
        ZoneId zona = ZoneId.of(local.getZonaHoraria());
        String pendientes = """
                 FROM turno t
                WHERE t.local_id = ? AND t.tipo <> 'bloqueo' AND t.estado = 'confirmado' AND t.fin <= ?
                  AND (?::uuid IS NULL OR t.profesional_id = ?::uuid)
                """;
        Object[] parametros = { local.getId(), Timestamp.from(ahora), profesional, profesional };
        Integer total = jdbc.queryForObject("SELECT count(*)" + pendientes, Integer.class, parametros);
        List<TurnoSinMarcar> turnos = jdbc.query("""
                SELECT t.id, t.inicio, (SELECT c.nombre FROM cliente c WHERE c.id = t.cliente_id) AS cliente,
                       (SELECT p.nombre FROM profesional p WHERE p.id = t.profesional_id) AS profesional,
                       ARRAY(SELECT s.nombre FROM turno_servicio ts JOIN servicio s ON s.id = ts.servicio_id
                             WHERE ts.turno_id = t.id ORDER BY s.orden, s.nombre) AS servicios,
                       (SELECT coalesce(sum(ts.precio), 0) FROM turno_servicio ts WHERE ts.turno_id = t.id) AS total
                """ + pendientes + "ORDER BY t.inicio DESC, t.id LIMIT " + MAXIMO,
                (fila, n) -> new TurnoSinMarcar(fila.getObject("id", UUID.class),
                        LocalDateTime.ofInstant(fila.getTimestamp("inicio").toInstant(), zona), fila.getString("cliente"),
                        fila.getString("profesional"), Arrays.asList((String[]) fila.getArray("servicios").getArray()),
                        fila.getLong("total")),
                parametros);
        return new SinMarcar(total == null ? 0 : total, turnos);
    }
}
