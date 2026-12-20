package ar.com.slotly.imagen;

import java.util.Optional;
import java.util.UUID;

// Dónde se guardan los bytes de las imágenes (D10, D13). Hoy en Postgres (AlmacenEnPostgres); si la base queda chica,
// se cambia por otra implementación (por ejemplo, Cloudflare R2, PD-20) sin tocar a quien sube, muestra o borra.
// Siempre por local: una imagen de otro local no existe para este.
public interface AlmacenDeImagenes {

    UUID guardar(UUID localId, String tipo, byte[] datos);

    Optional<Imagen> leer(UUID localId, UUID id);

    boolean existe(UUID localId, UUID id);

    void borrar(UUID localId, UUID id);

    record Imagen(String tipo, byte[] datos) {
    }
}
