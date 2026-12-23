package ar.com.slotly.imagen;

import java.util.Optional;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

// Las imágenes del local vistas por su URL pública (/api/publico/imagenes/{id}), que es lo que guardan las demás
// tablas (logo_url, foto_url, trabajo_foto.url...). Sabe si una URL es de una imagen de este local y borra las que ya
// nadie usa (HU-45 CA6), así una foto que el admin sacó no queda guardada para siempre.
@Component
public class Imagenes {

    private static final String PREFIJO = "/api/publico/imagenes/";
    private static final Pattern URL = Pattern.compile("/api/publico/imagenes/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})");

    private final AlmacenDeImagenes almacen;
    private final JdbcTemplate jdbc;

    Imagenes(AlmacenDeImagenes almacen, JdbcTemplate jdbc) {
        this.almacen = almacen;
        this.jdbc = jdbc;
    }

    public static String urlDe(UUID id) {
        return PREFIJO + id;
    }

    // El id de la imagen si la URL es de las que sirve la API; vacío para cualquier otra cosa (los archivos de la demo).
    public static Optional<UUID> idDe(String url) {
        if (url == null) {
            return Optional.empty();
        }
        Matcher m = URL.matcher(url);
        return m.matches() ? Optional.of(UUID.fromString(m.group(1))) : Optional.empty();
    }

    // true si la URL es de una imagen subida por este local. Una de otro local, inventada o externa, no.
    public boolean esDelLocal(UUID localId, String url) {
        return idDe(url).map(id -> almacen.existe(localId, id)).orElse(false);
    }

    // Borra la imagen si ninguna tabla la usa: ni otra foto de trabajo, ni la portada, ni un turno (el estilo copiado),
    // ni el logo, el fondo de la portada o la foto de un profesional o servicio. Las URLs que no son de la API (la demo) no se tocan.
    public void borrarSiNoSeUsa(UUID localId, String url) {
        Optional<UUID> id = idDe(url);
        if (id.isEmpty()) {
            return;
        }
        Boolean seUsa = jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM trabajo_foto WHERE local_id = ? AND url = ?)
                    OR EXISTS (SELECT 1 FROM lookbook WHERE local_id = ? AND portada_url = ?)
                    OR EXISTS (SELECT 1 FROM turno WHERE local_id = ? AND estilo_foto_url = ?)
                    OR EXISTS (SELECT 1 FROM local WHERE id = ? AND (logo_url = ? OR fondo_foto_url = ?))
                    OR EXISTS (SELECT 1 FROM profesional WHERE local_id = ? AND foto_url = ?)
                    OR EXISTS (SELECT 1 FROM servicio WHERE local_id = ? AND foto_url = ?)
                """, Boolean.class, localId, url, localId, url, localId, url, localId, url, url, localId, url, localId, url);
        if (!Boolean.TRUE.equals(seUsa)) {
            almacen.borrar(localId, id.get());
        }
    }
}
