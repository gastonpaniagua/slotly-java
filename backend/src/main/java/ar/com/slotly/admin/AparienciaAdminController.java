package ar.com.slotly.admin;

import java.util.Objects;
import java.util.UUID;

import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import ar.com.slotly.error.ValidacionException;
import ar.com.slotly.imagen.Imagenes;
import ar.com.slotly.local.LocalResolver;

// Cómo se ven la web y el panel del local: color, logo, portada, y el color y el modo del panel. Solo el admin.
// Va aparte de los datos y las reglas del local (LocalAdminController), así guardar una cosa nunca pisa la otra.
@RestController
class AparienciaAdminController {

    private static final String COLOR = "|#[0-9a-fA-F]{6}";

    private final LocalResolver localResolver;
    private final JdbcTemplate jdbc;
    private final Imagenes imagenes;

    AparienciaAdminController(LocalResolver localResolver, JdbcTemplate jdbc, Imagenes imagenes) {
        this.localResolver = localResolver;
        this.jdbc = jdbc;
        this.imagenes = imagenes;
    }

    // Lo opcional puede venir vacío o null (se guarda null).
    record Apariencia(
            // El color del local: el de la web. Null si todavía no lo eligió.
            @Schema(types = {"string", "null"})
            @Pattern(regexp = COLOR, message = "El color tiene que ser como #2e7d32.") String colorAcento,
            // Null: el panel usa el mismo color que la web.
            @Schema(types = {"string", "null"})
            @Pattern(regexp = COLOR, message = "El color tiene que ser como #2e7d32.") String colorPanel,
            @NotNull(message = "Elegí el modo del panel.")
            @Pattern(regexp = "claro|oscuro|auto", message = "Elegí el modo del panel.") String modoPanel,
            @Schema(types = {"string", "null"}) String logoUrl,
            // La foto se guarda aunque esté elegido el color liso.
            @NotNull(message = "Elegí el fondo de portada.")
            @Pattern(regexp = "color|foto", message = "Elegí el fondo de portada.") String fondoPortada,
            @Schema(types = {"string", "null"}) String fondoFotoUrl) {
    }

    @GetMapping("/api/admin/apariencia")
    @Operation(summary = "Los colores, el logo y la portada del local, y cómo se ve su panel")
    Apariencia ver(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host) {
        return buscar(localResolver.resolver(host).getId(), "");
    }

    @PutMapping("/api/admin/apariencia")
    @Transactional
    @Operation(summary = "Guarda la apariencia de la web y del panel")
    Apariencia guardar(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @Valid @RequestBody Apariencia pedido) {
        UUID local = localResolver.resolver(host).getId();
        Apariencia anterior = buscar(local, " FOR UPDATE");
        String logo = texto(pedido.logoUrl());
        String foto = texto(pedido.fondoFotoUrl());
        controlarImagen(local, "logoUrl", logo, anterior.logoUrl(), "El logo no es válido.");
        controlarImagen(local, "fondoFotoUrl", foto, anterior.fondoFotoUrl(), "La foto del local no es válida.");
        if (foto == null && pedido.fondoPortada().equals("foto")) {
            throw new ValidacionException("fondoFotoUrl", "Subí una foto del local o elegí color liso.");
        }
        jdbc.update("""
                UPDATE local SET color_acento = ?, color_panel = ?, modo_panel = ?, logo_url = ?, fondo_portada = ?, fondo_foto_url = ?
                WHERE id = ?
                """, color(pedido.colorAcento()), color(pedido.colorPanel()), pedido.modoPanel(), logo,
                pedido.fondoPortada(), foto, local);
        // Las que se sacaron, si nadie más las usa, no quedan guardadas para siempre.
        imagenes.borrarSiNoSeUsa(local, anterior.logoUrl());
        imagenes.borrarSiNoSeUsa(local, anterior.fondoFotoUrl());
        return buscar(local, "");
    }

    // Solo una imagen subida por este local (o la que ya tenía): nunca la de otro ni una externa.
    private void controlarImagen(UUID local, String campo, String url, String anterior, String mensaje) {
        if (url != null && !Objects.equals(url, anterior) && !imagenes.esDelLocal(local, url)) {
            throw new ValidacionException(campo, mensaje);
        }
    }

    private Apariencia buscar(UUID local, String bloqueo) {
        return jdbc.queryForObject("""
                SELECT color_acento, color_panel, modo_panel, logo_url, fondo_portada, fondo_foto_url FROM local WHERE id = ?
                """ + bloqueo, (fila, n) -> new Apariencia(
                fila.getString("color_acento"), fila.getString("color_panel"), fila.getString("modo_panel"),
                fila.getString("logo_url"), fila.getString("fondo_portada"), fila.getString("fondo_foto_url")), local);
    }

    private static String color(String valor) {
        String limpio = texto(valor);
        return limpio == null ? null : limpio.toLowerCase();
    }

    private static String texto(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }
}
