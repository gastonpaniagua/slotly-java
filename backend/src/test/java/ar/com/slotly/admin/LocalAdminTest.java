package ar.com.slotly.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.jayway.jsonpath.JsonPath;

import jakarta.servlet.http.Cookie;

import ar.com.slotly.BaseDeTest;
import ar.com.slotly.IntegrationTest;
import ar.com.slotly.RelojDeTest;
import ar.com.slotly.panel.PanelDeTest;
import ar.com.slotly.seguridad.IntentosDeIngreso;

// HU-32: configurar datos, imagen y reglas del local, contra la app completa.
// Reloj: lunes 16/11/2026 a las 9:00 en Buenos Aires. Ana hace Corte (30 min) y trabaja el martes de 10 a 13.
@IntegrationTest
class LocalAdminTest {

    private static final String CLAVE = "clave";

    // Una configuración completa y válida; cada test cambia lo que le importa.
    private static final String BASE = """
            {"nombre": "Barbería Nueva", "descripcion": "Cortes y barba.", "logoUrl": null, "colorAcento": "#C0392B",
             "fondoPortada": "color", "fondoFotoUrl": null,
             "whatsapp": "353 400-0000", "instagram": "@barberia.nueva", "tiktok": "", "facebook": null,
             "direccion": "San Martín 1200", "ciudad": "Villa María", "alias": "barberia.nueva", "titularCuenta": "Juan Pérez",
             "cbu": "0000003100000000000001", "linkResena": "https://g.page/r/abc/review",
             "intervaloMin": 15, "limpiezaMin": 0, "anticipacionMin": 60, "topeDias": 30, "cancelarHastaHoras": 3,
             "maxTurnosFuturos": 2}
            """;

    @Autowired
    MockMvc mockMvc;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    PasswordEncoder encoder;

    @Autowired
    IntentosDeIngreso intentos;

    @Autowired
    RelojDeTest reloj;

    UUID demoId;
    UUID anaId;
    UUID corteId;
    Cookie admin;

    @BeforeEach
    void preparar() throws Exception {
        reloj.fijar(Instant.parse("2026-11-16T12:00:00Z"));
        intentos.reiniciar();
        BaseDeTest.vaciar(jdbc);
        demoId = jdbc.queryForObject("INSERT INTO local (nombre, subdominio) VALUES ('Demo', 'demo') RETURNING id", UUID.class);
        corteId = jdbc.queryForObject(
                "INSERT INTO servicio (local_id, nombre, duracion_min, precio) VALUES (?, 'Corte', 30, 8000) RETURNING id",
                UUID.class, demoId);
        anaId = jdbc.queryForObject("INSERT INTO profesional (local_id, nombre) VALUES (?, 'Ana') RETURNING id", UUID.class, demoId);
        jdbc.update("INSERT INTO profesional_servicio (local_id, profesional_id, servicio_id) VALUES (?, ?, ?)", demoId, anaId, corteId);
        jdbc.update("INSERT INTO horario (local_id, profesional_id, dia_semana, hora_inicio, hora_fin) VALUES (?, ?, 2, '10:00', '13:00')",
                demoId, anaId);
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol) VALUES (?, 'duenio@demo.com', ?, 'admin')",
                demoId, encoder.encode(CLAVE));
        admin = PanelDeTest.ingresar(mockMvc, "demo", "duenio@demo.com", CLAVE);
    }

    @Test
    @DisplayName("HU-32 CA1: los datos guardados se ven en la web pública (color en minúsculas, redes sin @, WhatsApp normalizado)")
    void datosEnLaWebPublica() throws Exception {
        guardar(BASE)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.colorAcento").value("#c0392b"))
                .andExpect(jsonPath("$.whatsapp").value("+5493534000000"))
                .andExpect(jsonPath("$.instagram").value("barberia.nueva"))
                .andExpect(jsonPath("$.tiktok").doesNotExist())
                .andExpect(jsonPath("$.linkResena").value("https://g.page/r/abc/review"));

        mockMvc.perform(get("/api/publico/local").header(HttpHeaders.HOST, "demo.localhost"))
                .andExpect(jsonPath("$.nombre").value("Barbería Nueva"))
                .andExpect(jsonPath("$.colorAcento").value("#c0392b"))
                .andExpect(jsonPath("$.whatsapp").value("+5493534000000"))
                .andExpect(jsonPath("$.instagram").value("barberia.nueva"))
                .andExpect(jsonPath("$.direccion").value("San Martín 1200"));
        assertThat(jdbc.queryForObject("SELECT alias FROM local WHERE id = ?", String.class, demoId)).isEqualTo("barberia.nueva");
    }

    @Test
    @DisplayName("HU-32 CA2: un intervalo de 30 minutos cambia las horas que ofrece la reserva")
    void reglasEnLaDisponibilidad() throws Exception {
        guardar(BASE.replace("\"intervaloMin\": 15", "\"intervaloMin\": 30")).andExpect(status().isOk());

        mockMvc.perform(get("/api/publico/disponibilidad/horas").header(HttpHeaders.HOST, "demo.localhost")
                        .param("servicios", corteId.toString()).param("profesional", anaId.toString()).param("fecha", "2026-11-17"))
                .andExpect(jsonPath("$.horas", hasItem("10:30")))
                .andExpect(jsonPath("$.horas", everyItem(matchesPattern("\\d\\d:(00|30)"))));
    }

    @Test
    @DisplayName("HU-32 CA3: valores fuera de rango se rechazan con el mensaje de cada campo, y no se guarda nada")
    void fueraDeRango() throws Exception {
        guardar(BASE.replace("\"intervaloMin\": 15", "\"intervaloMin\": 61")
                        .replace("\"limpiezaMin\": 0", "\"limpiezaMin\": 31")
                        .replace("\"cbu\": \"0000003100000000000001\"", "\"cbu\": \"123\"")
                        .replace("\"colorAcento\": \"#C0392B\"", "\"colorAcento\": \"rojo\""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[*].campo", containsInAnyOrder("intervaloMin", "limpiezaMin", "cbu", "colorAcento")));

        assertThat(jdbc.queryForObject("SELECT nombre FROM local WHERE id = ?", String.class, demoId)).isEqualTo("Demo");
    }

    @Test
    @DisplayName("HU-32: un profesional no puede configurar el local (403)")
    void profesionalNo() throws Exception {
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol, profesional_id) VALUES (?, 'ana@demo.com', ?, 'profesional', ?)",
                demoId, encoder.encode(CLAVE), anaId);
        Cookie ana = PanelDeTest.ingresar(mockMvc, "demo", "ana@demo.com", CLAVE);

        mockMvc.perform(get("/api/admin/local").header(HttpHeaders.HOST, "demo.localhost").cookie(ana))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Fondo de portada: arranca en color liso; con foto, la web la muestra; al volver a color la oculta pero la conserva")
    void fondoDePortada() throws Exception {
        mockMvc.perform(get("/api/admin/local").header(HttpHeaders.HOST, "demo.localhost").cookie(admin))
                .andExpect(jsonPath("$.fondoPortada").value("color"));
        String foto = subirFoto("demo", admin);

        guardar(conFondo("foto", foto)).andExpect(status().isOk()).andExpect(jsonPath("$.fondoFotoUrl").value(foto));
        fotoPublica("demo").andExpect(jsonPath("$.fondoFotoUrl").value(foto));

        guardar(conFondo("color", foto)).andExpect(status().isOk()).andExpect(jsonPath("$.fondoFotoUrl").value(foto));
        fotoPublica("demo").andExpect(jsonPath("$.fondoFotoUrl").isEmpty());
        assertThat(existe(foto)).isTrue();
    }

    @Test
    @DisplayName("Fondo de portada: al reemplazar o quitar la foto, la anterior se borra; si también es el logo, queda")
    void fondoReemplazado() throws Exception {
        String primera = subirFoto("demo", admin);
        String segunda = subirFoto("demo", admin);
        guardar(conFondo("foto", primera)).andExpect(status().isOk());

        guardar(conFondo("foto", segunda).replace("\"logoUrl\": null", "\"logoUrl\": \"" + segunda + "\"")).andExpect(status().isOk());
        assertThat(existe(primera)).isFalse();

        guardar(BASE.replace("\"logoUrl\": null", "\"logoUrl\": \"" + segunda + "\"")).andExpect(status().isOk());
        assertThat(existe(segunda)).isTrue();
    }

    @Test
    @DisplayName("Fondo de portada: sin foto, con un valor desconocido o con una foto ajena o externa, no se guarda")
    void fondoInvalido() throws Exception {
        guardar(BASE.replace("\"fondoPortada\": \"color\"", "\"fondoPortada\": \"foto\"")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("fondoFotoUrl"));
        guardar(BASE.replace("\"fondoPortada\": \"color\"", "\"fondoPortada\": \"video\"")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("fondoPortada"));
        for (String url : new String[] {"https://otro.sitio/foto.webp", "/api/publico/imagenes/" + UUID.randomUUID()}) {
            guardar(conFondo("foto", url)).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errores[0].campo").value("fondoFotoUrl"));
        }
    }

    @Test
    @DisplayName("Fondo de portada: es de cada local; otro no puede usar su foto, verla ni cambiarla")
    void fondoDeCadaLocal() throws Exception {
        UUID otraId = jdbc.queryForObject("INSERT INTO local (nombre, subdominio) VALUES ('Otra', 'otra') RETURNING id", UUID.class);
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol) VALUES (?, 'duenio@otra.com', ?, 'admin')",
                otraId, encoder.encode(CLAVE));
        Cookie adminOtra = PanelDeTest.ingresar(mockMvc, "otra", "duenio@otra.com", CLAVE);
        String deOtra = subirFoto("otra", adminOtra);
        String deDemo = subirFoto("demo", admin);

        guardar(conFondo("foto", deOtra)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("fondoFotoUrl"));
        guardar(conFondo("foto", deDemo)).andExpect(status().isOk());

        fotoPublica("otra").andExpect(jsonPath("$.fondoFotoUrl").isEmpty());
        mockMvc.perform(get(deDemo).header(HttpHeaders.HOST, "demo.localhost")).andExpect(status().isOk());
        mockMvc.perform(get(deDemo).header(HttpHeaders.HOST, "otra.localhost")).andExpect(status().isNotFound());
        // La sesión de un local no sirve en el otro.
        int estado = mockMvc.perform(put("/api/admin/local").header(HttpHeaders.HOST, "otra.localhost").cookie(admin)
                .contentType(MediaType.APPLICATION_JSON).content(BASE).with(PanelDeTest.conCsrf())).andReturn().getResponse().getStatus();
        assertThat(estado).isIn(401, 403);
        assertThat(jdbc.queryForObject("SELECT nombre FROM local WHERE id = ?", String.class, otraId)).isEqualTo("Otra");
    }

    private static String conFondo(String fondo, String foto) {
        return BASE.replace("\"fondoPortada\": \"color\", \"fondoFotoUrl\": null",
                "\"fondoPortada\": \"" + fondo + "\", \"fondoFotoUrl\": \"" + foto + "\"");
    }

    private String subirFoto(String local, Cookie sesion) throws Exception {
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

    private ResultActions fotoPublica(String local) throws Exception {
        return mockMvc.perform(get("/api/publico/local").header(HttpHeaders.HOST, local + ".localhost")).andExpect(status().isOk());
    }

    private ResultActions guardar(String cuerpo) throws Exception {
        return mockMvc.perform(put("/api/admin/local").header(HttpHeaders.HOST, "demo.localhost").cookie(admin)
                .contentType(MediaType.APPLICATION_JSON).content(cuerpo).with(PanelDeTest.conCsrf()));
    }
}
