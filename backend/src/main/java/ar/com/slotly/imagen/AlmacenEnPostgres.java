package ar.com.slotly.imagen;

import java.sql.Timestamp;
import java.time.Clock;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

// Las imágenes en la tabla imagen (V10): misma base y mismo backup, sin servicios externos ni costos.
@Component
class AlmacenEnPostgres implements AlmacenDeImagenes {

    private final JdbcTemplate jdbc;
    private final Clock reloj;

    AlmacenEnPostgres(JdbcTemplate jdbc, Clock reloj) {
        this.jdbc = jdbc;
        this.reloj = reloj;
    }

    @Override
    public UUID guardar(UUID localId, String tipo, byte[] datos) {
        return jdbc.queryForObject("INSERT INTO imagen (local_id, tipo, datos, creado_en) VALUES (?, ?, ?, ?) RETURNING id",
                UUID.class, localId, tipo, datos, Timestamp.from(reloj.instant()));
    }

    @Override
    public Optional<Imagen> leer(UUID localId, UUID id) {
        return jdbc.query("SELECT tipo, datos FROM imagen WHERE id = ? AND local_id = ?",
                (fila, n) -> new Imagen(fila.getString("tipo"), fila.getBytes("datos")), id, localId)
                .stream().findFirst();
    }

    @Override
    public boolean existe(UUID localId, UUID id) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM imagen WHERE id = ? AND local_id = ?)", Boolean.class, id, localId));
    }

    @Override
    public void borrar(UUID localId, UUID id) {
        jdbc.update("DELETE FROM imagen WHERE id = ? AND local_id = ?", id, localId);
    }
}
