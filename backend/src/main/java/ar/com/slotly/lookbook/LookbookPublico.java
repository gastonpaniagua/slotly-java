package ar.com.slotly.lookbook;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import io.swagger.v3.oas.annotations.media.Schema;

// La revista tal como la ve el cliente (HU-40, HU-41): solo si está activa y tiene trabajos publicados, y solo con
// los trabajos publicados del local, en el orden del admin. El precio y la duración salen del servicio en este
// momento (no se copian), así siempre están al día; un servicio o profesional desactivado no se muestra.
@Service
public class LookbookPublico {

    private final JdbcTemplate jdbc;

    LookbookPublico(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record Revista(
            String nombre,
            String titulo,
            @Schema(types = {"string", "null"}) String subtitulo,
            @Schema(types = {"string", "null"}) String edicion,
            @Schema(types = {"string", "null"}) String lema,
            @Schema(types = {"string", "null"}) String portadaUrl,
            @Schema(allowableValues = {"urban_dark", "minimal_light", "classic_barber"}) String estilo,
            @Schema(types = {"string", "null"}) String colorPrincipal,
            @Schema(types = {"string", "null"}) String colorFondo,
            @Schema(types = {"string", "null"}) String colorTexto,
            String textoContraportada,
            List<Trabajo> trabajos) {
    }

    public record Trabajo(
            UUID id,
            String nombre,
            @Schema(types = {"string", "null"}) String descripcion,
            @Schema(types = {"string", "null"}) String categoria,
            @Schema(allowableValues = {"automatica", "completa", "superior", "detalles", "antes_despues"}) String composicion,
            boolean destacado,
            // Contenido ilustrativo: el front lo muestra con ese cartel.
            boolean demo,
            @Schema(types = {"string", "null"}) String profesional,
            @Schema(types = {"object", "null"}) ServicioDelTrabajo servicio,
            List<Foto> fotos) {
    }

    public record ServicioDelTrabajo(UUID id, String nombre, int duracionMin, int precio) {
    }

    public record Foto(
            String url,
            @Schema(allowableValues = {"principal", "extra", "antes", "despues"}) String papel,
            int encuadreX,
            int encuadreY,
            @Schema(types = {"string", "null"}) String textoAlternativo) {
    }

    // Para la home: si hay que dejarle lugar a la sección (HU-40 CA8), sin pedir toda la revista.
    public boolean hayRevista(UUID localId) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM lookbook l JOIN trabajo t ON t.local_id = l.local_id
                               WHERE l.local_id = ? AND l.activo AND t.publicado)
                """, Boolean.class, localId));
    }

    public Optional<Revista> revista(UUID localId) {
        List<Revista> revistas = jdbc.query("""
                SELECT nombre, titulo, subtitulo, edicion, lema, portada_url, estilo, color_principal, color_fondo,
                       color_texto, texto_contraportada
                FROM lookbook WHERE local_id = ? AND activo
                """, (f, n) -> new Revista(f.getString("nombre"), f.getString("titulo"), f.getString("subtitulo"),
                        f.getString("edicion"), f.getString("lema"), f.getString("portada_url"), f.getString("estilo"),
                        f.getString("color_principal"), f.getString("color_fondo"), f.getString("color_texto"),
                        f.getString("texto_contraportada"), trabajos(localId)),
                localId);
        // Una revista sin trabajos publicados no se muestra (HU-40 CA8: nada de revistas vacías).
        return revistas.stream().filter(r -> !r.trabajos().isEmpty()).findFirst();
    }

    private List<Trabajo> trabajos(UUID localId) {
        Map<UUID, List<Foto>> fotos = fotos(localId);
        return jdbc.query("""
                SELECT t.id, t.nombre, t.descripcion, c.nombre AS categoria, t.composicion, t.destacado, t.demo,
                       p.nombre AS profesional, s.id AS servicio_id, s.nombre AS servicio, s.duracion_min, s.precio
                FROM trabajo t
                LEFT JOIN categoria_trabajo c ON c.local_id = t.local_id AND c.id = t.categoria_id
                LEFT JOIN profesional p ON p.local_id = t.local_id AND p.id = t.profesional_id AND p.activo
                LEFT JOIN servicio s ON s.local_id = t.local_id AND s.id = t.servicio_id AND s.activo
                WHERE t.local_id = ? AND t.publicado
                ORDER BY t.orden, t.creado_en, t.id
                """, (f, n) -> {
                    UUID id = f.getObject("id", UUID.class);
                    UUID servicioId = f.getObject("servicio_id", UUID.class);
                    return new Trabajo(id, f.getString("nombre"), f.getString("descripcion"), f.getString("categoria"),
                            f.getString("composicion"), f.getBoolean("destacado"), f.getBoolean("demo"),
                            f.getString("profesional"),
                            servicioId == null ? null : new ServicioDelTrabajo(servicioId, f.getString("servicio"),
                                    f.getInt("duracion_min"), f.getInt("precio")),
                            fotos.getOrDefault(id, List.of()));
                }, localId);
    }

    // Todas las fotos de los trabajos publicados en una sola consulta: la principal primero, después antes, después
    // y las extras en su orden.
    private Map<UUID, List<Foto>> fotos(UUID localId) {
        Map<UUID, List<Foto>> porTrabajo = new LinkedHashMap<>();
        jdbc.query("""
                SELECT f.trabajo_id, f.url, f.papel, f.encuadre_x, f.encuadre_y, f.texto_alternativo
                FROM trabajo_foto f JOIN trabajo t ON t.local_id = f.local_id AND t.id = f.trabajo_id
                WHERE f.local_id = ? AND t.publicado
                ORDER BY array_position(ARRAY['principal', 'antes', 'despues', 'extra'], f.papel), f.orden, f.id
                """, fila -> {
                    porTrabajo.computeIfAbsent(fila.getObject("trabajo_id", UUID.class), k -> new ArrayList<>())
                        .add(new Foto(fila.getString("url"), fila.getString("papel"), fila.getInt("encuadre_x"),
                                fila.getInt("encuadre_y"), fila.getString("texto_alternativo")));
                }, localId);
        return porTrabajo;
    }
}
