package ar.com.slotly.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.jayway.jsonpath.JsonPath;

import jakarta.servlet.http.Cookie;

import ar.com.slotly.BaseDeTest;
import ar.com.slotly.IntegrationTest;
import ar.com.slotly.panel.PanelDeTest;
import ar.com.slotly.seguridad.IntentosDeIngreso;

// La apariencia de la web y del panel (V19), contra la app completa.
@IntegrationTest
class AparienciaAdminTest {

    private static final String CLAVE = "clave";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    PasswordEncoder encoder;

    @Autowired
    IntentosDeIngreso intentos;

    UUID demoId;
    UUID otraId;
    Cookie admin;

    @BeforeEach
    void preparar() throws Exception {
        intentos.reiniciar();
        BaseDeTest.vaciar(jdbc);
        demoId = crearLocal("demo");
        otraId = crearLocal("otra");
        admin = PanelDeTest.ingresar(mockMvc, "demo", "duenio@demo.com", CLAVE);
    }

    @Test
    @DisplayName("Un local nuevo arranca sin color, con el panel igual a la web, en modo claro y portada lisa")
    void valoresPorDefecto() throws Exception {
        mockMvc.perform(get("/api/admin/apariencia").header(HttpHeaders.HOST, "demo.localhost").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.colorAcento").isEmpty())
                .andExpect(jsonPath("$.colorPanel").isEmpty())
                .andExpect(jsonPath("$.modoPanel").value("claro"))
                .andExpect(jsonPath("$.fondoPortada").value("color"));
        publico("demo").andExpect(jsonPath("$.colorPanel").isEmpty()).andExpect(jsonPath("$.modoPanel").value("claro"));
    }

    @Test
    @DisplayName("El panel puede tener su color y su modo, sin tocar el de la web; y volver a usar el mismo")
    void colorDelPanel() throws Exception {
        guardar(cuerpo("#2E7D32", "#1F4FA3", "oscuro", null, "color", null)).andExpect(status().isOk())
                .andExpect(jsonPath("$.colorAcento").value("#2e7d32"))
                .andExpect(jsonPath("$.colorPanel").value("#1f4fa3"));
        publico("demo").andExpect(jsonPath("$.colorAcento").value("#2e7d32"))
                .andExpect(jsonPath("$.colorPanel").value("#1f4fa3"))
                .andExpect(jsonPath("$.modoPanel").value("oscuro"));
        publico("otra").andExpect(jsonPath("$.colorPanel").isEmpty()).andExpect(jsonPath("$.modoPanel").value("claro"));

        guardar(cuerpo("#2e7d32", "", "auto", null, "color", null)).andExpect(status().isOk())
                .andExpect(jsonPath("$.colorPanel").isEmpty())
                .andExpect(jsonPath("$.modoPanel").value("auto"));
    }

    @Test
    @DisplayName("Un color o un modo que no existe se rechaza en su campo, y no se guarda nada")
    void valoresInvalidos() throws Exception {
        guardar(cuerpo("rojo", "#12", "noche", null, "video", null)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[*].campo",
                        containsInAnyOrder("colorAcento", "colorPanel", "modoPanel", "fondoPortada")));
        guardar(cuerpo("#2e7d32", null, null, null, "color", null)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("modoPanel"));
        guardar(cuerpo("#2e7d32", null, "claro", null, "foto", null)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("fondoFotoUrl"));
        publico("demo").andExpect(jsonPath("$.colorAcento").isEmpty());
    }

    @Test
    @DisplayName("El logo y la foto tienen que ser imágenes de este local")
    void imagenesAjenas() throws Exception {
        String deOtra = subirImagen("otra", PanelDeTest.ingresar(mockMvc, "otra", "duenio@otra.com", CLAVE));
        for (String url : new String[] {"https://otro.sitio/logo.png", deOtra}) {
            guardar(cuerpo(null, null, "claro", url, "color", null)).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errores[0].campo").value("logoUrl"));
            guardar(cuerpo(null, null, "claro", null, "foto", url)).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errores[0].campo").value("fondoFotoUrl"));
        }
    }

    @Test
    @DisplayName("Al cambiar el logo o la foto se borra la anterior, salvo que se siga usando; con color liso la foto se conserva")
    void imagenesReemplazadas() throws Exception {
        String logo = subirImagen("demo", admin);
        String foto = subirImagen("demo", admin);
        guardar(cuerpo(null, null, "claro", logo, "foto", foto)).andExpect(status().isOk());
        publico("demo").andExpect(jsonPath("$.logoUrl").value(logo)).andExpect(jsonPath("$.fondoFotoUrl").value(foto));

        guardar(cuerpo(null, null, "claro", logo, "color", foto)).andExpect(status().isOk());
        publico("demo").andExpect(jsonPath("$.fondoFotoUrl").isEmpty());
        assertThat(existe(foto)).isTrue();

        // Otra foto en su lugar: la anterior se borra.
        String otraFoto = subirImagen("demo", admin);
        guardar(cuerpo(null, null, "claro", logo, "foto", otraFoto)).andExpect(status().isOk());
        assertThat(existe(foto)).isFalse();

        // La foto pasa a ser el logo: se borra el logo anterior, y ella queda.
        guardar(cuerpo(null, null, "claro", otraFoto, "color", null)).andExpect(status().isOk());
        assertThat(existe(logo)).isFalse();
        assertThat(existe(otraFoto)).isTrue();
        // Las imágenes son de cada local: desde otro no se ven.
        mockMvc.perform(get(otraFoto).header(HttpHeaders.HOST, "demo.localhost")).andExpect(status().isOk());
        mockMvc.perform(get(otraFoto).header(HttpHeaders.HOST, "otra.localhost")).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Guardar la apariencia no toca los datos del local, y guardar los datos no toca el color ni el modo del panel")
    void noSePisan() throws Exception {
        jdbc.update("UPDATE local SET descripcion = 'Cortes', intervalo_min = 20 WHERE id = ?", demoId);
        guardar(cuerpo("#2e7d32", "#1f4fa3", "oscuro", null, "color", null)).andExpect(status().isOk());
        assertThat(jdbc.queryForObject("SELECT descripcion || intervalo_min FROM local WHERE id = ?", String.class, demoId))
                .isEqualTo("Cortes20");

        String datos = mockMvc.perform(get("/api/admin/local").header(HttpHeaders.HOST, "demo.localhost").cookie(admin))
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        assertThat(datos).doesNotContain("colorAcento", "logoUrl", "fondoPortada");
        // Una pestaña vieja todavía manda el color acá: se rechaza entero, no se guarda a medias.
        guardarDatos(datos.replaceFirst("\\{", "{\"colorAcento\": \"#ff0000\", ")).andExpect(status().isBadRequest());
        guardarDatos(datos).andExpect(status().isOk());
        publico("demo").andExpect(jsonPath("$.colorAcento").value("#2e7d32"))
                .andExpect(jsonPath("$.colorPanel").value("#1f4fa3"))
                .andExpect(jsonPath("$.modoPanel").value("oscuro"));
    }

    @Test
    @DisplayName("Solo el admin de ese local: ni sin sesión, ni un profesional, ni el admin de otro")
    void permisos() throws Exception {
        UUID ana = jdbc.queryForObject("INSERT INTO profesional (local_id, nombre) VALUES (?, 'Ana') RETURNING id", UUID.class, demoId);
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol, profesional_id) VALUES (?, 'ana@demo.com', ?, 'profesional', ?)",
                demoId, encoder.encode(CLAVE), ana);
        Cookie profesional = PanelDeTest.ingresar(mockMvc, "demo", "ana@demo.com", CLAVE);
        String cuerpo = cuerpo("#2e7d32", null, "oscuro", null, "color", null);

        mockMvc.perform(get("/api/admin/apariencia").header(HttpHeaders.HOST, "demo.localhost")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/apariencia").header(HttpHeaders.HOST, "demo.localhost").cookie(profesional))
                .andExpect(status().isForbidden());
        guardar("demo", profesional, cuerpo).andExpect(status().isForbidden());
        int enOtro = guardar("otra", admin, cuerpo).andReturn().getResponse().getStatus();
        assertThat(enOtro).isIn(401, 403);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM local WHERE modo_panel = 'claro'", Integer.class)).isEqualTo(2);
    }

    private UUID crearLocal(String nombre) {
        UUID id = jdbc.queryForObject("INSERT INTO local (nombre, subdominio) VALUES (?, ?) RETURNING id", UUID.class, nombre, nombre);
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol) VALUES (?, ?, ?, 'admin')",
                id, "duenio@" + nombre + ".com", encoder.encode(CLAVE));
        return id;
    }

    private static String cuerpo(String color, String colorPanel, String modo, String logo, String fondo, String foto) {
        return "{\"colorAcento\": %s, \"colorPanel\": %s, \"modoPanel\": %s, \"logoUrl\": %s, \"fondoPortada\": %s, \"fondoFotoUrl\": %s}"
                .formatted(json(color), json(colorPanel), json(modo), json(logo), json(fondo), json(foto));
    }

    private static String json(String valor) {
        return valor == null ? "null" : "\"" + valor + "\"";
    }

    private ResultActions guardar(String cuerpo) throws Exception {
        return guardar("demo", admin, cuerpo);
    }

    private ResultActions guardar(String local, Cookie sesion, String cuerpo) throws Exception {
        return mockMvc.perform(put("/api/admin/apariencia").header(HttpHeaders.HOST, local + ".localhost").cookie(sesion)
                .contentType(MediaType.APPLICATION_JSON).content(cuerpo).with(PanelDeTest.conCsrf()));
    }

    private ResultActions guardarDatos(String cuerpo) throws Exception {
        return mockMvc.perform(put("/api/admin/local").header(HttpHeaders.HOST, "demo.localhost").cookie(admin)
                .contentType(MediaType.APPLICATION_JSON).content(cuerpo).with(PanelDeTest.conCsrf()));
    }

    private ResultActions publico(String local) throws Exception {
        return mockMvc.perform(get("/api/publico/local").header(HttpHeaders.HOST, local + ".localhost")).andExpect(status().isOk());
    }

    private String subirImagen(String local, Cookie sesion) throws Exception {
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1};
        return JsonPath.read(mockMvc.perform(multipart("/api/admin/imagenes")
                        .file(new MockMultipartFile("archivo", "foto.png", "image/png", png))
                        .header(HttpHeaders.HOST, local + ".localhost").cookie(sesion).with(PanelDeTest.conCsrf()))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.url");
    }

    private boolean existe(String url) {
        return jdbc.queryForObject("SELECT count(*) FROM imagen WHERE id = ?::uuid", Integer.class,
                url.substring(url.lastIndexOf('/') + 1)) == 1;
    }
}
