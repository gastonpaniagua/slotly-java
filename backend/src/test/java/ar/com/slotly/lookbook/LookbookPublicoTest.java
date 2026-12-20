package ar.com.slotly.lookbook;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import ar.com.slotly.BaseDeTest;
import ar.com.slotly.IntegrationTest;

// GET /api/publico/lookbook y el aviso tieneLookbook de la home, de punta a punta contra Postgres real.
@IntegrationTest
class LookbookPublicoTest {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    JdbcTemplate jdbc;

    UUID demoId;
    UUID otraId;

    @BeforeEach
    void prepararBase() {
        BaseDeTest.vaciar(jdbc);
        demoId = crearLocal("demo");
        otraId = crearLocal("otra");
    }

    @Test
    @DisplayName("HU-40 CA8: sin revista, apagada o sin trabajos publicados, no hay sección ni revista")
    void sinRevistaNoHaySeccion() throws Exception {
        pedirRevista("demo").andExpect(status().isNotFound()).andExpect(jsonPath("$.codigo").value("LOOKBOOK_NO_DISPONIBLE"));
        pedirLocal().andExpect(jsonPath("$.tieneLookbook").value(false));

        crearRevista(demoId, true);
        crearTrabajo(demoId, "Low Fade", 1, false);
        pedirRevista("demo").andExpect(status().isNotFound());
        pedirLocal().andExpect(jsonPath("$.tieneLookbook").value(false));

        jdbc.update("UPDATE trabajo SET publicado = true");
        jdbc.update("UPDATE lookbook SET activo = false");
        pedirRevista("demo").andExpect(status().isNotFound());
        pedirLocal().andExpect(jsonPath("$.tieneLookbook").value(false));

        jdbc.update("UPDATE lookbook SET activo = true");
        pedirRevista("demo").andExpect(status().isOk());
        pedirLocal().andExpect(jsonPath("$.tieneLookbook").value(true));
    }

    @Test
    @DisplayName("HU-40 y HU-46: la revista trae su configuración; los colores vacíos vienen en null")
    void configuracionDeLaRevista() throws Exception {
        crearRevista(demoId, true);
        jdbc.update("UPDATE lookbook SET edicion = 'VOL. 01', estilo = 'classic_barber', color_principal = '#c8a46e'");
        crearTrabajo(demoId, "Low Fade", 1, true);

        pedirRevista("demo")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.nombre").value("THE LOOKBOOK"))
            .andExpect(jsonPath("$.titulo").value("Encontrá tu próximo estilo."))
            .andExpect(jsonPath("$.edicion").value("VOL. 01"))
            .andExpect(jsonPath("$.estilo").value("classic_barber"))
            .andExpect(jsonPath("$.colorPrincipal").value("#c8a46e"))
            .andExpect(jsonPath("$.colorFondo").isEmpty())
            .andExpect(jsonPath("$.textoContraportada").value("Tu próximo estilo empieza acá."));
    }

    @Test
    @DisplayName("HU-41 CA5 y HU-44 CA3: solo los trabajos publicados, en el orden del admin")
    void soloPublicadosEnOrden() throws Exception {
        crearRevista(demoId, true);
        crearTrabajo(demoId, "Mullet", 2, true);
        crearTrabajo(demoId, "Oculto", 0, false);
        crearTrabajo(demoId, "Low Fade", 1, true);

        pedirRevista("demo").andExpect(jsonPath("$.trabajos[*].nombre", contains("Low Fade", "Mullet")));
    }

    @Test
    @DisplayName("HU-41 CA5 y HU-04: cada local ve solo su revista y sus trabajos")
    void cadaLocalLaSuya() throws Exception {
        crearRevista(demoId, true);
        crearTrabajo(demoId, "Low Fade", 1, true);
        crearRevista(otraId, true);
        crearTrabajo(otraId, "Melena larga", 1, true);

        pedirRevista("demo").andExpect(jsonPath("$.trabajos[*].nombre", contains("Low Fade")));
        pedirRevista("otra").andExpect(jsonPath("$.trabajos[*].nombre", contains("Melena larga")));
    }

    @Test
    @DisplayName("HU-41 CA1 y CA2: el trabajo trae categoría, profesional y el precio y la duración actuales del servicio")
    void datosDelTrabajo() throws Exception {
        crearRevista(demoId, true);
        UUID servicio = jdbc.queryForObject("""
                INSERT INTO servicio (local_id, nombre, duracion_min, precio) VALUES (?, 'Corte', 30, 8000) RETURNING id
                """, UUID.class, demoId);
        UUID ana = jdbc.queryForObject("INSERT INTO profesional (local_id, nombre) VALUES (?, 'Ana') RETURNING id",
                UUID.class, demoId);
        UUID categoria = jdbc.queryForObject(
                "INSERT INTO categoria_trabajo (local_id, nombre) VALUES (?, 'Degradés') RETURNING id", UUID.class, demoId);
        UUID trabajo = crearTrabajo(demoId, "Low Fade", 1, true);
        jdbc.update("""
                UPDATE trabajo SET descripcion = 'Degradé bajo', servicio_id = ?, profesional_id = ?, categoria_id = ?,
                                   destacado = true, demo = true
                WHERE id = ?
                """, servicio, ana, categoria, trabajo);

        jdbc.update("UPDATE servicio SET precio = 9500, duracion_min = 40");

        pedirRevista("demo")
            .andExpect(jsonPath("$.trabajos[0].descripcion").value("Degradé bajo"))
            .andExpect(jsonPath("$.trabajos[0].categoria").value("Degradés"))
            .andExpect(jsonPath("$.trabajos[0].profesional").value("Ana"))
            .andExpect(jsonPath("$.trabajos[0].servicio.id").value(servicio.toString()))
            .andExpect(jsonPath("$.trabajos[0].servicio.nombre").value("Corte"))
            .andExpect(jsonPath("$.trabajos[0].servicio.precio").value(9500))
            .andExpect(jsonPath("$.trabajos[0].servicio.duracionMin").value(40))
            .andExpect(jsonPath("$.trabajos[0].composicion").value("automatica"))
            .andExpect(jsonPath("$.trabajos[0].destacado").value(true))
            .andExpect(jsonPath("$.trabajos[0].demo").value(true));
    }

    @Test
    @DisplayName("HU-42 CA3: un servicio o profesional desactivado no aparece en el trabajo, que sigue en la revista")
    void servicioYProfesionalDesactivados() throws Exception {
        crearRevista(demoId, true);
        UUID servicio = jdbc.queryForObject("""
                INSERT INTO servicio (local_id, nombre, duracion_min, precio, activo)
                VALUES (?, 'Corte', 30, 8000, false) RETURNING id
                """, UUID.class, demoId);
        UUID ana = jdbc.queryForObject(
                "INSERT INTO profesional (local_id, nombre, activo) VALUES (?, 'Ana', false) RETURNING id", UUID.class, demoId);
        UUID trabajo = crearTrabajo(demoId, "Low Fade", 1, true);
        jdbc.update("UPDATE trabajo SET servicio_id = ?, profesional_id = ? WHERE id = ?", servicio, ana, trabajo);

        pedirRevista("demo")
            .andExpect(jsonPath("$.trabajos[0].nombre").value("Low Fade"))
            .andExpect(jsonPath("$.trabajos[0].servicio").isEmpty())
            .andExpect(jsonPath("$.trabajos[0].profesional").isEmpty());
    }

    @Test
    @DisplayName("HU-41 CA1 y CA3: las fotos vienen con la principal primero, después antes, después y extras en orden")
    void fotosEnOrden() throws Exception {
        crearRevista(demoId, true);
        UUID trabajo = crearTrabajo(demoId, "Mullet", 1, true);
        UUID sinFotos = crearTrabajo(demoId, "Buzz Cut", 2, true);
        insertarFoto(trabajo, "/extra-2.webp", "extra", 2);
        insertarFoto(trabajo, "/despues.webp", "despues", 0);
        insertarFoto(trabajo, "/extra-1.webp", "extra", 1);
        insertarFoto(trabajo, "/principal.webp", "principal", 9);
        insertarFoto(trabajo, "/antes.webp", "antes", 0);
        jdbc.update("UPDATE trabajo_foto SET encuadre_x = 30, texto_alternativo = 'Mullet de perfil' WHERE papel = 'principal'");

        pedirRevista("demo")
            .andExpect(jsonPath("$.trabajos[0].fotos[*].url",
                    contains("/principal.webp", "/antes.webp", "/despues.webp", "/extra-1.webp", "/extra-2.webp")))
            .andExpect(jsonPath("$.trabajos[0].fotos[0].papel").value("principal"))
            .andExpect(jsonPath("$.trabajos[0].fotos[0].encuadreX").value(30))
            .andExpect(jsonPath("$.trabajos[0].fotos[0].encuadreY").value(50))
            .andExpect(jsonPath("$.trabajos[0].fotos[0].textoAlternativo").value("Mullet de perfil"))
            .andExpect(jsonPath("$.trabajos[1].id").value(sinFotos.toString()))
            .andExpect(jsonPath("$.trabajos[1].fotos", hasSize(0)));
    }

    private ResultActions pedirRevista(String subdominio) throws Exception {
        return mockMvc.perform(get("/api/publico/lookbook").header(HttpHeaders.HOST, subdominio + ".localhost:5173"));
    }

    private ResultActions pedirLocal() throws Exception {
        return mockMvc.perform(get("/api/publico/local").header(HttpHeaders.HOST, "demo.localhost:5173"));
    }

    private UUID crearLocal(String subdominio) {
        return jdbc.queryForObject("INSERT INTO local (nombre, subdominio) VALUES ('Barbería', ?) RETURNING id",
                UUID.class, subdominio);
    }

    private void crearRevista(UUID local, boolean activo) {
        jdbc.update("INSERT INTO lookbook (local_id, activo, creado_en, actualizado_en) VALUES (?, ?, now(), now())",
                local, activo);
    }

    private UUID crearTrabajo(UUID local, String nombre, int orden, boolean publicado) {
        return jdbc.queryForObject("""
                INSERT INTO trabajo (local_id, nombre, orden, publicado, creado_en, actualizado_en)
                VALUES (?, ?, ?, ?, now(), now()) RETURNING id
                """, UUID.class, local, nombre, orden, publicado);
    }

    private void insertarFoto(UUID trabajo, String url, String papel, int orden) {
        jdbc.update("INSERT INTO trabajo_foto (local_id, trabajo_id, url, papel, orden) VALUES (?, ?, ?, ?, ?)",
                demoId, trabajo, url, papel, orden);
    }
}
