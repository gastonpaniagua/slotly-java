package ar.com.slotly.lookbook;

import java.sql.Timestamp;
import java.time.Clock;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import ar.com.slotly.error.SlotlyException;
import ar.com.slotly.error.ValidacionException;
import ar.com.slotly.imagen.Imagenes;
import ar.com.slotly.local.LocalResolver;

// La revista y las categorías del local en el panel (HU-44 CA2, HU-46). Todo /api/admin/** es solo del admin
// (SecurityConfig) y del local del subdominio (SesionDelLocalFilter): un id de otro local da 404 (HU-44 CA4).
// Los textos se guardan tal cual (sin HTML): React los muestra como texto, nunca como HTML, y la CSP frena scripts.
@RestController
class LookbookAdminController {

    // Las categorías de ejemplo del pedido: el admin las suma con un botón, nunca se cargan solas (HU-44 CA2).
    static final List<String> CATEGORIAS_DE_EJEMPLO = List.of("Degradés", "Cortes urbanos", "Cortes clásicos",
            "Cortes modernos", "Barba", "Color", "Diseños y freestyle", "Antes y después");

    private static final String COLOR = "#[0-9a-f]{6}";
    private static final String MENSAJE_COLOR = "El color va en formato #rrggbb (minúsculas).";

    private static final RowMapper<CategoriaAdmin> CATEGORIA = (f, n) -> new CategoriaAdmin(f.getObject("id", UUID.class),
            f.getString("nombre"), f.getInt("trabajos"));

    private final LocalResolver localResolver;
    private final JdbcTemplate jdbc;
    private final Clock reloj;
    private final Imagenes imagenes;
    private final LimitesDelLookbook limites;

    LookbookAdminController(LocalResolver localResolver, JdbcTemplate jdbc, Clock reloj, Imagenes imagenes,
            LimitesDelLookbook limites) {
        this.localResolver = localResolver;
        this.jdbc = jdbc;
        this.reloj = reloj;
        this.imagenes = imagenes;
        this.limites = limites;
    }

    record RevistaAdmin(
            boolean activo,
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
            LimitesDelLookbook.Limites limites) {
    }

    // HU-46 CA1 y CA2: las mismas reglas que la base (V14), con un mensaje por campo.
    record RevistaRequest(
            @NotNull Boolean activo,
            @NotBlank(message = "Ingresá el nombre de la revista.")
            @Size(max = 40, message = "El nombre puede tener hasta 40 caracteres.") String nombre,
            @NotBlank(message = "Ingresá el título.")
            @Size(max = 80, message = "El título puede tener hasta 80 caracteres.") String titulo,
            @Schema(types = {"string", "null"})
            @Size(max = 160, message = "El subtítulo puede tener hasta 160 caracteres.") String subtitulo,
            @Schema(types = {"string", "null"})
            @Size(max = 20, message = "La edición puede tener hasta 20 caracteres.") String edicion,
            @Schema(types = {"string", "null"})
            @Size(max = 80, message = "El lema puede tener hasta 80 caracteres.") String lema,
            @Schema(types = {"string", "null"}) String portadaUrl,
            @NotNull(message = "Elegí un estilo.") String estilo,
            @Schema(types = {"string", "null"}) @Pattern(regexp = COLOR, message = MENSAJE_COLOR) String colorPrincipal,
            @Schema(types = {"string", "null"}) @Pattern(regexp = COLOR, message = MENSAJE_COLOR) String colorFondo,
            @Schema(types = {"string", "null"}) @Pattern(regexp = COLOR, message = MENSAJE_COLOR) String colorTexto,
            @NotBlank(message = "Ingresá el texto de la contraportada.")
            @Size(max = 160, message = "El texto de la contraportada puede tener hasta 160 caracteres.")
            String textoContraportada) {
    }

    // trabajos: cuántos tienen esa categoría (para avisar antes de borrarla).
    record CategoriaAdmin(UUID id, String nombre, int trabajos) {
    }

    record CategoriaRequest(
            @NotBlank(message = "Ingresá el nombre.")
            @Size(max = 40, message = "El nombre puede tener hasta 40 caracteres.") String nombre) {
    }

    @GetMapping("/api/admin/lookbook")
    @Operation(summary = "La configuración de la revista y los límites del local; si no existe, la crea apagada (HU-46)")
    RevistaAdmin revista(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host) {
        UUID local = localId(host);
        asegurarRevista(local);
        return buscarRevista(local);
    }

    @PutMapping("/api/admin/lookbook")
    @Transactional
    @Operation(summary = "Guarda la configuración de la revista: prenderla, textos, portada, estilo y colores (HU-46)")
    RevistaAdmin guardarRevista(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @Valid @RequestBody RevistaRequest pedido) {
        UUID local = localId(host);
        asegurarRevista(local);
        if (!limites.delLocal(local).estilos().contains(pedido.estilo())) {
            throw new ValidacionException("estilo", "Ese estilo no está disponible.");
        }
        String portadaAnterior = jdbc.queryForObject("SELECT portada_url FROM lookbook WHERE local_id = ? FOR UPDATE",
                String.class, local);
        String portada = texto(pedido.portadaUrl());
        // La portada es una imagen subida por este local, o la que ya tenía (por ejemplo, la de la demo).
        if (portada != null && !portada.equals(portadaAnterior) && !imagenes.esDelLocal(local, portada)) {
            throw new ValidacionException("portadaUrl", "La foto de portada no es válida.");
        }
        jdbc.update("""
                UPDATE lookbook SET activo = ?, nombre = ?, titulo = ?, subtitulo = ?, edicion = ?, lema = ?,
                                    portada_url = ?, estilo = ?, color_principal = ?, color_fondo = ?, color_texto = ?,
                                    texto_contraportada = ?, actualizado_en = ?
                WHERE local_id = ?
                """, pedido.activo(), pedido.nombre().trim(), pedido.titulo().trim(), texto(pedido.subtitulo()),
                texto(pedido.edicion()), texto(pedido.lema()), portada, pedido.estilo(), texto(pedido.colorPrincipal()),
                texto(pedido.colorFondo()), texto(pedido.colorTexto()), pedido.textoContraportada().trim(), ahora(), local);
        if (portadaAnterior != null && !portadaAnterior.equals(portada)) {
            imagenes.borrarSiNoSeUsa(local, portadaAnterior);
        }
        return buscarRevista(local);
    }

    @GetMapping("/api/admin/lookbook/categorias")
    @Operation(summary = "Las categorías de trabajos del local (HU-44 CA2)")
    List<CategoriaAdmin> categorias(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host) {
        return listarCategorias(localId(host));
    }

    @PostMapping("/api/admin/lookbook/categorias")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @Operation(summary = "Crea una categoría (HU-44 CA2)")
    CategoriaAdmin crearCategoria(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @Valid @RequestBody CategoriaRequest pedido) {
        UUID local = localId(host);
        bloquearCategorias(local);
        String nombre = pedido.nombre().trim();
        if (cantidadDeCategorias(local) >= limites.delLocal(local).maxCategorias()) {
            throw limiteDeCategorias();
        }
        rechazarRepetida(local, nombre, null);
        UUID id = jdbc.queryForObject("""
                INSERT INTO categoria_trabajo (local_id, nombre, orden)
                VALUES (?, ?, (SELECT coalesce(max(orden), 0) + 1 FROM categoria_trabajo WHERE local_id = ?)) RETURNING id
                """, UUID.class, local, nombre, local);
        return buscarCategoria(local, id);
    }

    @PutMapping("/api/admin/lookbook/categorias/{id}")
    @Transactional
    @Operation(summary = "Renombra una categoría (HU-44 CA2)")
    CategoriaAdmin renombrarCategoria(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @PathVariable UUID id, @Valid @RequestBody CategoriaRequest pedido) {
        UUID local = localId(host);
        bloquearCategorias(local);
        String nombre = pedido.nombre().trim();
        rechazarRepetida(local, nombre, id);
        if (jdbc.update("UPDATE categoria_trabajo SET nombre = ? WHERE id = ? AND local_id = ?", nombre, id, local) == 0) {
            throw categoriaNoEncontrada();
        }
        return buscarCategoria(local, id);
    }

    @DeleteMapping("/api/admin/lookbook/categorias/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Borra una categoría; sus trabajos quedan sin categoría (HU-44 CA2)")
    void borrarCategoria(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host, @PathVariable UUID id) {
        if (jdbc.update("DELETE FROM categoria_trabajo WHERE id = ? AND local_id = ?", id, localId(host)) == 0) {
            throw categoriaNoEncontrada();
        }
    }

    // Suma las de ejemplo que todavía no tiene (sin distinguir mayúsculas), hasta el límite.
    @PostMapping("/api/admin/lookbook/categorias/ejemplos")
    @Transactional
    @Operation(summary = "Suma las categorías de ejemplo que falten (HU-44 CA2)")
    List<CategoriaAdmin> sumarEjemplos(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host) {
        UUID local = localId(host);
        bloquearCategorias(local);
        int lugar = limites.delLocal(local).maxCategorias() - cantidadDeCategorias(local);
        for (String nombre : CATEGORIAS_DE_EJEMPLO) {
            if (lugar <= 0) {
                break;
            }
            lugar -= jdbc.update("""
                    INSERT INTO categoria_trabajo (local_id, nombre, orden)
                    SELECT ?, ?, (SELECT coalesce(max(orden), 0) + 1 FROM categoria_trabajo WHERE local_id = ?)
                    WHERE NOT EXISTS (SELECT 1 FROM categoria_trabajo WHERE local_id = ? AND lower(nombre) = lower(?))
                    """, local, nombre, local, local, nombre);
        }
        return listarCategorias(local);
    }

    private void asegurarRevista(UUID local) {
        jdbc.update("""
                INSERT INTO lookbook (local_id, creado_en, actualizado_en) VALUES (?, ?, ?) ON CONFLICT (local_id) DO NOTHING
                """, local, ahora(), ahora());
    }

    private RevistaAdmin buscarRevista(UUID local) {
        LimitesDelLookbook.Limites delLocal = limites.delLocal(local);
        return jdbc.queryForObject("""
                SELECT activo, nombre, titulo, subtitulo, edicion, lema, portada_url, estilo, color_principal,
                       color_fondo, color_texto, texto_contraportada
                FROM lookbook WHERE local_id = ?
                """, (f, n) -> new RevistaAdmin(f.getBoolean("activo"), f.getString("nombre"), f.getString("titulo"),
                        f.getString("subtitulo"), f.getString("edicion"), f.getString("lema"), f.getString("portada_url"),
                        f.getString("estilo"), f.getString("color_principal"), f.getString("color_fondo"),
                        f.getString("color_texto"), f.getString("texto_contraportada"), delLocal),
                local);
    }

    private List<CategoriaAdmin> listarCategorias(UUID local) {
        return jdbc.query("""
                SELECT c.id, c.nombre, (SELECT count(*) FROM trabajo t WHERE t.local_id = c.local_id AND t.categoria_id = c.id) AS trabajos
                FROM categoria_trabajo c WHERE c.local_id = ? ORDER BY c.orden, c.nombre
                """, CATEGORIA, local);
    }

    private CategoriaAdmin buscarCategoria(UUID local, UUID id) {
        return jdbc.queryForObject("""
                SELECT c.id, c.nombre, (SELECT count(*) FROM trabajo t WHERE t.local_id = c.local_id AND t.categoria_id = c.id) AS trabajos
                FROM categoria_trabajo c WHERE c.id = ? AND c.local_id = ?
                """, CATEGORIA, id, local);
    }

    // Dos pedidos a la vez no pueden pasar los dos el límite ni crear dos categorías iguales: se bloquea la revista
    // del local (que existe siempre que se administra) mientras se cuenta y se inserta.
    private void bloquearCategorias(UUID local) {
        asegurarRevista(local);
        jdbc.queryForObject("SELECT 1 FROM lookbook WHERE local_id = ? FOR UPDATE", Integer.class, local);
    }

    private int cantidadDeCategorias(UUID local) {
        Integer cantidad = jdbc.queryForObject("SELECT count(*) FROM categoria_trabajo WHERE local_id = ?", Integer.class, local);
        return cantidad == null ? 0 : cantidad;
    }

    private void rechazarRepetida(UUID local, String nombre, UUID salvo) {
        Boolean repetida = jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM categoria_trabajo
                               WHERE local_id = ? AND lower(nombre) = lower(?) AND id IS DISTINCT FROM ?::uuid)
                """, Boolean.class, local, nombre, salvo);
        if (Boolean.TRUE.equals(repetida)) {
            throw new ValidacionException("nombre", "Ya hay una categoría con ese nombre.");
        }
    }

    private Timestamp ahora() {
        return Timestamp.from(reloj.instant());
    }

    private UUID localId(String host) {
        return localResolver.resolver(host).getId();
    }

    private static String texto(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    private static SlotlyException limiteDeCategorias() {
        return new SlotlyException(HttpStatus.CONFLICT, "LIMITE_ALCANZADO", "Llegaste al máximo de categorías.");
    }

    private static SlotlyException categoriaNoEncontrada() {
        return new SlotlyException(HttpStatus.NOT_FOUND, "CATEGORIA_NO_ENCONTRADA", "No existe esa categoría.");
    }
}
