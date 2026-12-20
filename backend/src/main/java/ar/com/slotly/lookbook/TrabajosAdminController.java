package ar.com.slotly.lookbook;

import java.sql.Timestamp;
import java.time.Clock;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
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
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import ar.com.slotly.error.SlotlyException;
import ar.com.slotly.error.ValidacionException;
import ar.com.slotly.imagen.Imagenes;
import ar.com.slotly.local.LocalResolver;

// Los trabajos del Lookbook en el panel (HU-44, HU-45). Un trabajo se guarda entero, con sus fotos: el panel sube
// cada foto a /api/admin/imagenes (que la valida por su contenido) y después manda la lista completa. Las fotos que
// salen de la lista se borran si nadie más las usa (HU-45 CA6). Solo admin y solo su local, como todo /api/admin/**.
@RestController
class TrabajosAdminController {

    private final LocalResolver localResolver;
    private final JdbcTemplate jdbc;
    private final Clock reloj;
    private final Imagenes imagenes;
    private final LimitesDelLookbook limites;

    TrabajosAdminController(LocalResolver localResolver, JdbcTemplate jdbc, Clock reloj, Imagenes imagenes,
            LimitesDelLookbook limites) {
        this.localResolver = localResolver;
        this.jdbc = jdbc;
        this.reloj = reloj;
        this.imagenes = imagenes;
        this.limites = limites;
    }

    record TrabajoAdmin(
            UUID id,
            String nombre,
            @Schema(types = {"string", "null"}) String descripcion,
            @Schema(types = {"string", "null"}) UUID categoriaId,
            @Schema(types = {"string", "null"}) UUID profesionalId,
            @Schema(types = {"string", "null"}) UUID servicioId,
            @Schema(allowableValues = {"automatica", "completa", "superior", "detalles", "antes_despues"}) String composicion,
            int orden,
            boolean publicado,
            boolean destacado,
            boolean demo,
            List<FotoAdmin> fotos) {
    }

    record FotoAdmin(
            String url,
            @Schema(allowableValues = {"principal", "extra", "antes", "despues"}) String papel,
            int encuadreX,
            int encuadreY,
            @Schema(types = {"string", "null"}) String textoAlternativo) {
    }

    record TrabajoRequest(
            @NotBlank(message = "Ingresá el nombre.")
            @Size(max = 60, message = "El nombre puede tener hasta 60 caracteres.") String nombre,
            @Schema(types = {"string", "null"})
            @Size(max = 280, message = "La descripción puede tener hasta 280 caracteres.") String descripcion,
            @Schema(types = {"string", "null"}) UUID categoriaId,
            @Schema(types = {"string", "null"}) UUID profesionalId,
            @Schema(types = {"string", "null"}) UUID servicioId,
            @NotNull(message = "Elegí una composición.")
            @Pattern(regexp = "automatica|completa|superior|detalles|antes_despues", message = "Esa composición no existe.")
            String composicion,
            @NotNull Boolean publicado,
            @NotNull Boolean destacado,
            @NotNull @Valid List<FotoRequest> fotos) {
    }

    record FotoRequest(
            @NotBlank String url,
            @NotNull @Pattern(regexp = "principal|extra|antes|despues", message = "Ese papel de foto no existe.") String papel,
            @NotNull @Min(0) @Max(100) Integer encuadreX,
            @NotNull @Min(0) @Max(100) Integer encuadreY,
            @Schema(types = {"string", "null"})
            @Size(max = 120, message = "El texto alternativo puede tener hasta 120 caracteres.") String textoAlternativo) {
    }

    record OrdenRequest(@NotEmpty List<UUID> ids) {
    }

    @GetMapping("/api/admin/lookbook/trabajos")
    @Operation(summary = "Todos los trabajos del local, también los ocultos, en el orden de la revista (HU-44)")
    List<TrabajoAdmin> listar(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host) {
        return trabajos(localId(host), null);
    }

    @PostMapping("/api/admin/lookbook/trabajos")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @Operation(summary = "Crea un trabajo con sus fotos; queda último en la revista (HU-44 CA1, HU-45)")
    TrabajoAdmin crear(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @Valid @RequestBody TrabajoRequest pedido) {
        UUID local = localId(host);
        bloquearLookbook(local);
        controlarLimiteDeTrabajos(local);
        validar(local, pedido, List.of());
        UUID id = jdbc.queryForObject("""
                INSERT INTO trabajo (local_id, nombre, descripcion, categoria_id, profesional_id, servicio_id, composicion,
                                     orden, publicado, destacado, creado_en, actualizado_en)
                VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT coalesce(max(orden), 0) + 1 FROM trabajo WHERE local_id = ?), ?, ?, ?, ?)
                RETURNING id
                """, UUID.class, local, pedido.nombre().trim(), texto(pedido.descripcion()), pedido.categoriaId(),
                pedido.profesionalId(), pedido.servicioId(), pedido.composicion(), local, pedido.publicado(),
                pedido.destacado(), ahora(), ahora());
        guardarFotos(local, id, pedido.fotos());
        return buscar(local, id);
    }

    @PutMapping("/api/admin/lookbook/trabajos/{id}")
    @Transactional
    @Operation(summary = "Edita un trabajo y sus fotos, también para publicarlo u ocultarlo (HU-44 CA1 y CA3, HU-45)")
    TrabajoAdmin editar(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @PathVariable UUID id, @Valid @RequestBody TrabajoRequest pedido) {
        UUID local = localId(host);
        // FOR UPDATE: dos ediciones del mismo trabajo a la vez se hacen una después de la otra.
        if (jdbc.query("SELECT 1 FROM trabajo WHERE id = ? AND local_id = ? FOR UPDATE", (f, n) -> 1, id, local).isEmpty()) {
            throw trabajoNoEncontrado();
        }
        List<String> anteriores = urlsDeFotos(local, id);
        validar(local, pedido, anteriores);
        jdbc.update("""
                UPDATE trabajo SET nombre = ?, descripcion = ?, categoria_id = ?, profesional_id = ?, servicio_id = ?,
                                   composicion = ?, publicado = ?, destacado = ?, actualizado_en = ?
                WHERE id = ? AND local_id = ?
                """, pedido.nombre().trim(), texto(pedido.descripcion()), pedido.categoriaId(), pedido.profesionalId(),
                pedido.servicioId(), pedido.composicion(), pedido.publicado(), pedido.destacado(), ahora(), id, local);
        jdbc.update("DELETE FROM trabajo_foto WHERE trabajo_id = ? AND local_id = ?", id, local);
        guardarFotos(local, id, pedido.fotos());
        borrarImagenesQueSalieron(local, anteriores);
        return buscar(local, id);
    }

    @DeleteMapping("/api/admin/lookbook/trabajos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    @Operation(summary = "Borra un trabajo y sus fotos; los turnos que lo eligieron conservan el nombre (HU-44, HU-43 CA2)")
    void borrar(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host, @PathVariable UUID id) {
        UUID local = localId(host);
        List<String> fotos = urlsDeFotos(local, id);
        if (jdbc.update("DELETE FROM trabajo WHERE id = ? AND local_id = ?", id, local) == 0) {
            throw trabajoNoEncontrado();
        }
        borrarImagenesQueSalieron(local, fotos);
    }

    // Una copia como base para otro trabajo: mismas fotos (no se duplican los archivos) y datos, oculta y al final.
    @PostMapping("/api/admin/lookbook/trabajos/{id}/duplicar")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @Operation(summary = "Duplica un trabajo como base para otro; la copia queda oculta (HU-44 CA1)")
    TrabajoAdmin duplicar(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host, @PathVariable UUID id) {
        UUID local = localId(host);
        bloquearLookbook(local);
        controlarLimiteDeTrabajos(local);
        List<UUID> copias = jdbc.queryForList("""
                INSERT INTO trabajo (local_id, nombre, descripcion, categoria_id, profesional_id, servicio_id, composicion,
                                     orden, publicado, destacado, demo, creado_en, actualizado_en)
                SELECT local_id, left(nombre || ' (copia)', 60), descripcion, categoria_id, profesional_id, servicio_id,
                       composicion, (SELECT coalesce(max(orden), 0) + 1 FROM trabajo WHERE local_id = ?), false, false, demo, ?, ?
                FROM trabajo WHERE id = ? AND local_id = ?
                RETURNING id
                """, UUID.class, local, ahora(), ahora(), id, local);
        if (copias.isEmpty()) {
            throw trabajoNoEncontrado();
        }
        UUID copia = copias.get(0);
        jdbc.update("""
                INSERT INTO trabajo_foto (local_id, trabajo_id, url, orden, papel, encuadre_x, encuadre_y, texto_alternativo)
                SELECT local_id, ?, url, orden, papel, encuadre_x, encuadre_y, texto_alternativo
                FROM trabajo_foto WHERE trabajo_id = ? AND local_id = ?
                """, copia, id, local);
        return buscar(local, copia);
    }

    // El orden de la revista: el de la lista que manda el panel después de arrastrar (HU-44 CA3).
    @PostMapping("/api/admin/lookbook/trabajos/orden")
    @Transactional
    @Operation(summary = "Cambia el orden de los trabajos: el de la lista de ids (HU-44 CA3)")
    List<TrabajoAdmin> ordenar(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @Valid @RequestBody OrdenRequest pedido) {
        UUID local = localId(host);
        bloquearLookbook(local);
        Integer delLocal = jdbc.queryForObject("SELECT count(*) FROM trabajo WHERE local_id = ?", Integer.class, local);
        if (delLocal == null || delLocal != pedido.ids().size() || pedido.ids().stream().distinct().count() != delLocal) {
            throw new SlotlyException(HttpStatus.BAD_REQUEST, "VALIDACION", "El orden tiene que incluir todos los trabajos, una vez.");
        }
        for (int i = 0; i < pedido.ids().size(); i++) {
            if (jdbc.update("UPDATE trabajo SET orden = ? WHERE id = ? AND local_id = ?", i + 1, pedido.ids().get(i), local) == 0) {
                throw trabajoNoEncontrado();
            }
        }
        return trabajos(local, null);
    }

    // Lo que las anotaciones no pueden ver: que las relaciones y las fotos sean de este local, y las reglas entre fotos.
    // anteriores: las URLs que el trabajo ya tenía (se pueden conservar aunque no sean de la API, como las de la demo).
    private void validar(UUID local, TrabajoRequest pedido, List<String> anteriores) {
        if (pedido.categoriaId() != null && !existe("categoria_trabajo", pedido.categoriaId(), local)) {
            throw new SlotlyException(HttpStatus.NOT_FOUND, "CATEGORIA_NO_ENCONTRADA", "No existe esa categoría.");
        }
        if (pedido.profesionalId() != null && !existe("profesional", pedido.profesionalId(), local)) {
            throw new SlotlyException(HttpStatus.NOT_FOUND, "PROFESIONAL_NO_ENCONTRADO", "No existe ese profesional.");
        }
        if (pedido.servicioId() != null && !existe("servicio", pedido.servicioId(), local)) {
            throw new SlotlyException(HttpStatus.NOT_FOUND, "SERVICIO_NO_ENCONTRADO", "No existe ese servicio.");
        }
        List<FotoRequest> fotos = pedido.fotos();
        if (fotos.size() > limites.delLocal(local).maxFotosPorTrabajo()) {
            throw new SlotlyException(HttpStatus.CONFLICT, "LIMITE_ALCANZADO",
                    "Cada trabajo puede tener hasta " + limites.delLocal(local).maxFotosPorTrabajo() + " fotos.");
        }
        Set<String> urls = new HashSet<>();
        Set<String> papeles = new HashSet<>();
        for (FotoRequest foto : fotos) {
            if (!urls.add(foto.url())) {
                throw new ValidacionException("fotos", "Esa foto está dos veces.");
            }
            if (!foto.papel().equals("extra") && !papeles.add(foto.papel())) {
                throw new ValidacionException("fotos", "Puede haber una sola foto " + nombreDelPapel(foto.papel()) + ".");
            }
            if (!anteriores.contains(foto.url()) && !imagenes.esDelLocal(local, foto.url())) {
                throw new ValidacionException("fotos", "Una de las fotos no es válida. Volvé a subirla.");
            }
        }
        if (!fotos.isEmpty() && !papeles.contains("principal")) {
            throw new ValidacionException("fotos", "Elegí cuál es la foto principal.");
        }
        // HU-40/41: nada de páginas rotas. Publicado, siempre con su foto principal.
        if (pedido.publicado() && !papeles.contains("principal")) {
            throw new ValidacionException("fotos", "Para publicarlo, subí al menos la foto principal.");
        }
        if (pedido.composicion().equals("antes_despues") && !(papeles.contains("antes") && papeles.contains("despues"))) {
            throw new ValidacionException("composicion", "Para el antes y después, marcá una foto de antes y una de después.");
        }
    }

    private void guardarFotos(UUID local, UUID trabajo, List<FotoRequest> fotos) {
        for (int i = 0; i < fotos.size(); i++) {
            FotoRequest foto = fotos.get(i);
            jdbc.update("""
                    INSERT INTO trabajo_foto (local_id, trabajo_id, url, orden, papel, encuadre_x, encuadre_y, texto_alternativo)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """, local, trabajo, foto.url(), i, foto.papel(), foto.encuadreX(), foto.encuadreY(),
                    texto(foto.textoAlternativo()));
        }
    }

    // Después de guardar: las imágenes que el trabajo ya no tiene se borran si no las usa nadie más.
    private void borrarImagenesQueSalieron(UUID local, List<String> anteriores) {
        for (String url : anteriores) {
            imagenes.borrarSiNoSeUsa(local, url);
        }
    }

    private void controlarLimiteDeTrabajos(UUID local) {
        Integer cantidad = jdbc.queryForObject("SELECT count(*) FROM trabajo WHERE local_id = ?", Integer.class, local);
        int maximo = limites.delLocal(local).maxTrabajos();
        if (cantidad != null && cantidad >= maximo) {
            throw new SlotlyException(HttpStatus.CONFLICT, "LIMITE_ALCANZADO",
                    "Llegaste al máximo de " + maximo + " trabajos. Borrá alguno para sumar otro.");
        }
    }

    // Dos altas a la vez no pueden pasar las dos el límite: se bloquea la revista del local mientras se cuenta.
    private void bloquearLookbook(UUID local) {
        jdbc.update("""
                INSERT INTO lookbook (local_id, creado_en, actualizado_en) VALUES (?, ?, ?) ON CONFLICT (local_id) DO NOTHING
                """, local, ahora(), ahora());
        jdbc.queryForObject("SELECT 1 FROM lookbook WHERE local_id = ? FOR UPDATE", Integer.class, local);
    }

    // La tabla es siempre una de las tres de arriba (nunca un dato que viene de afuera).
    private boolean existe(String tabla, UUID id, UUID local) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM " + tabla + " WHERE id = ? AND local_id = ?)", Boolean.class, id, local));
    }

    private List<String> urlsDeFotos(UUID local, UUID trabajo) {
        return jdbc.queryForList("SELECT url FROM trabajo_foto WHERE trabajo_id = ? AND local_id = ?", String.class,
                trabajo, local);
    }

    private TrabajoAdmin buscar(UUID local, UUID id) {
        return trabajos(local, id).get(0);
    }

    // Los trabajos del local (o uno solo, si se pasa el id) con sus fotos en el orden en que se guardaron.
    private List<TrabajoAdmin> trabajos(UUID local, UUID soloEste) {
        Map<UUID, List<FotoAdmin>> fotos = new LinkedHashMap<>();
        jdbc.query("""
                SELECT trabajo_id, url, papel, encuadre_x, encuadre_y, texto_alternativo FROM trabajo_foto
                WHERE local_id = ? AND (?::uuid IS NULL OR trabajo_id = ?::uuid) ORDER BY orden, id
                """, fila -> {
                    fotos.computeIfAbsent(fila.getObject("trabajo_id", UUID.class), k -> new ArrayList<>())
                        .add(new FotoAdmin(fila.getString("url"), fila.getString("papel"), fila.getInt("encuadre_x"),
                                fila.getInt("encuadre_y"), fila.getString("texto_alternativo")));
                }, local, soloEste, soloEste);
        return jdbc.query("""
                SELECT id, nombre, descripcion, categoria_id, profesional_id, servicio_id, composicion, orden, publicado,
                       destacado, demo
                FROM trabajo WHERE local_id = ? AND (?::uuid IS NULL OR id = ?::uuid) ORDER BY orden, creado_en, id
                """, (f, n) -> {
                    UUID id = f.getObject("id", UUID.class);
                    return new TrabajoAdmin(id, f.getString("nombre"), f.getString("descripcion"),
                            f.getObject("categoria_id", UUID.class), f.getObject("profesional_id", UUID.class),
                            f.getObject("servicio_id", UUID.class), f.getString("composicion"), f.getInt("orden"),
                            f.getBoolean("publicado"), f.getBoolean("destacado"), f.getBoolean("demo"),
                            fotos.getOrDefault(id, List.of()));
                }, local, soloEste, soloEste);
    }

    private Timestamp ahora() {
        return Timestamp.from(reloj.instant());
    }

    private UUID localId(String host) {
        return localResolver.resolver(host).getId();
    }

    private static String nombreDelPapel(String papel) {
        return switch (papel) {
            case "principal" -> "principal";
            case "antes" -> "de antes";
            default -> "de después";
        };
    }

    private static String texto(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    private static SlotlyException trabajoNoEncontrado() {
        return new SlotlyException(HttpStatus.NOT_FOUND, "TRABAJO_NO_ENCONTRADO", "No existe ese trabajo.");
    }
}
