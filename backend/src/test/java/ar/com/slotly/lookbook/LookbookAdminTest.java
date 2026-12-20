package ar.com.slotly.lookbook;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Arrays;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;

import jakarta.servlet.http.Cookie;

import ar.com.slotly.BaseDeTest;
import ar.com.slotly.IntegrationTest;
import ar.com.slotly.panel.PanelDeTest;
import ar.com.slotly.seguridad.IntentosDeIngreso;

// HU-44, HU-45 y HU-46: el Lookbook desde el panel, contra la app completa.
@IntegrationTest
class LookbookAdminTest {

    private static final String CLAVE = "clave";
    private static final byte[] PNG = conFirma(200, 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A);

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
    UUID corteId;
    UUID anaId;
    Cookie admin;
    Cookie profesional;
    Cookie adminDeOtra;

    @BeforeEach
    void preparar() throws Exception {
        intentos.reiniciar();
        BaseDeTest.vaciar(jdbc);
        demoId = jdbc.queryForObject("INSERT INTO local (nombre, subdominio) VALUES ('Demo', 'demo') RETURNING id", UUID.class);
        otraId = jdbc.queryForObject("INSERT INTO local (nombre, subdominio) VALUES ('Otra', 'otra') RETURNING id", UUID.class);
        corteId = jdbc.queryForObject("""
                INSERT INTO servicio (local_id, nombre, duracion_min, precio) VALUES (?, 'Corte', 30, 8000) RETURNING id
                """, UUID.class, demoId);
        anaId = jdbc.queryForObject("INSERT INTO profesional (local_id, nombre) VALUES (?, 'Ana') RETURNING id",
                UUID.class, demoId);
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol) VALUES (?, 'duenio@demo.com', ?, 'admin')",
                demoId, encoder.encode(CLAVE));
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol, profesional_id) VALUES (?, 'ana@demo.com', ?, 'profesional', ?)",
                demoId, encoder.encode(CLAVE), anaId);
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol) VALUES (?, 'duenio@otra.com', ?, 'admin')",
                otraId, encoder.encode(CLAVE));
        admin = PanelDeTest.ingresar(mockMvc, "demo", "duenio@demo.com", CLAVE);
        profesional = PanelDeTest.ingresar(mockMvc, "demo", "ana@demo.com", CLAVE);
        adminDeOtra = PanelDeTest.ingresar(mockMvc, "otra", "duenio@otra.com", CLAVE);
    }

    // ---- Permisos ----

    @Test
    @DisplayName("HU-44 CA5: sin sesión da 401 y un profesional da 403, al leer y al modificar")
    void permisos() throws Exception {
        mockMvc.perform(get("/api/admin/lookbook/trabajos").header(HttpHeaders.HOST, "demo.localhost"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/lookbook").header(HttpHeaders.HOST, "demo.localhost").cookie(profesional))
                .andExpect(status().isForbidden());
        enviar(post("/api/admin/lookbook/trabajos"), profesional, trabajo("Low Fade", false, "[]"))
                .andExpect(status().isForbidden());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM trabajo", Integer.class)).isZero();
    }

    // ---- Revista ----

    @Test
    @DisplayName("HU-46 CA1: la primera vez la revista aparece apagada, con los textos por defecto y los límites")
    void revistaPorDefecto() throws Exception {
        enviar(get("/api/admin/lookbook"), admin, "")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activo").value(false))
                .andExpect(jsonPath("$.nombre").value("THE LOOKBOOK"))
                .andExpect(jsonPath("$.estilo").value("urban_dark"))
                .andExpect(jsonPath("$.limites.maxTrabajos").value(60))
                .andExpect(jsonPath("$.limites.maxFotosPorTrabajo").value(4))
                .andExpect(jsonPath("$.limites.estilos", contains("urban_dark", "minimal_light", "classic_barber")));
    }

    @Test
    @DisplayName("HU-46 CA1 y CA2: guarda la revista; los textos vacíos quedan en null")
    void guardarRevista() throws Exception {
        String portada = subirImagen(admin, "demo");

        enviar(put("/api/admin/lookbook"), admin, revista("classic_barber", "\"" + portada + "\"", "\"#c8a46e\""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activo").value(true))
                .andExpect(jsonPath("$.nombre").value("EDICIÓN DE VERANO"))
                .andExpect(jsonPath("$.subtitulo").isEmpty())
                .andExpect(jsonPath("$.portadaUrl").value(portada))
                .andExpect(jsonPath("$.estilo").value("classic_barber"))
                .andExpect(jsonPath("$.colorPrincipal").value("#c8a46e"));
    }

    @Test
    @DisplayName("HU-46: rechaza un estilo que no existe, un color mal escrito y una portada de otro local o externa")
    void revistaInvalida() throws Exception {
        enviar(put("/api/admin/lookbook"), admin, revista("canvas", "null", "null"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("estilo"));
        enviar(put("/api/admin/lookbook"), admin, revista("urban_dark", "null", "\"#C8A46E\""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("colorPrincipal"));
        String deOtra = subirImagen(adminDeOtra, "otra");
        for (String portada : new String[] {deOtra, "https://otro.sitio/foto.webp", "/api/publico/imagenes/" + UUID.randomUUID()}) {
            enviar(put("/api/admin/lookbook"), admin, revista("urban_dark", "\"" + portada + "\"", "null"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errores[0].campo").value("portadaUrl"));
        }
    }

    @Test
    @DisplayName("HU-45 CA6: al cambiar la portada, la anterior se borra de la base")
    void cambiarPortada() throws Exception {
        String primera = subirImagen(admin, "demo");
        String segunda = subirImagen(admin, "demo");
        enviar(put("/api/admin/lookbook"), admin, revista("urban_dark", "\"" + primera + "\"", "null")).andExpect(status().isOk());

        enviar(put("/api/admin/lookbook"), admin, revista("urban_dark", "\"" + segunda + "\"", "null")).andExpect(status().isOk());

        assertThat(existeImagen(primera)).isFalse();
        assertThat(existeImagen(segunda)).isTrue();
    }

    // ---- Categorías ----

    @Test
    @DisplayName("HU-44 CA2: crear, renombrar y borrar categorías; el nombre no se repite aunque cambien las mayúsculas")
    void categorias() throws Exception {
        String id = idDe(enviar(post("/api/admin/lookbook/categorias"), admin, "{\"nombre\": \" Degradés \"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("Degradés")));
        enviar(post("/api/admin/lookbook/categorias"), admin, "{\"nombre\": \"Barba\"}").andExpect(status().isCreated());

        enviar(post("/api/admin/lookbook/categorias"), admin, "{\"nombre\": \"barba\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("nombre"));
        enviar(put("/api/admin/lookbook/categorias/" + id), admin, "{\"nombre\": \"BARBA\"}")
                .andExpect(status().isBadRequest());

        enviar(put("/api/admin/lookbook/categorias/" + id), admin, "{\"nombre\": \"Fades\"}")
                .andExpect(jsonPath("$.nombre").value("Fades"));
        enviar(delete("/api/admin/lookbook/categorias/" + id), admin, "").andExpect(status().isNoContent());
        enviar(get("/api/admin/lookbook/categorias"), admin, "").andExpect(jsonPath("$[*].nombre", contains("Barba")));
    }

    @Test
    @DisplayName("HU-44 CA2: las de ejemplo se suman con el botón, sin repetir las que ya están")
    void categoriasDeEjemplo() throws Exception {
        enviar(post("/api/admin/lookbook/categorias"), admin, "{\"nombre\": \"barba\"}").andExpect(status().isCreated());

        enviar(post("/api/admin/lookbook/categorias/ejemplos"), admin, "")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(8)))
                .andExpect(jsonPath("$[0].nombre").value("barba"));
        enviar(post("/api/admin/lookbook/categorias/ejemplos"), admin, "").andExpect(jsonPath("$", hasSize(8)));
    }

    @Test
    @DisplayName("HU-44 CA4: una categoría de otro local da 404")
    void categoriaDeOtroLocal() throws Exception {
        String ajena = idDe(enviar(post("/api/admin/lookbook/categorias"), adminDeOtra, "{\"nombre\": \"Color\"}", "otra"));

        enviar(put("/api/admin/lookbook/categorias/" + ajena), admin, "{\"nombre\": \"Mía\"}")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("CATEGORIA_NO_ENCONTRADA"));
        enviar(delete("/api/admin/lookbook/categorias/" + ajena), admin, "").andExpect(status().isNotFound());
        enviar(post("/api/admin/lookbook/trabajos"), admin,
                trabajo("Low Fade", false, "[]").replace("\"categoriaId\": null", "\"categoriaId\": \"" + ajena + "\""))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("CATEGORIA_NO_ENCONTRADA"));
    }

    // ---- Trabajos ----

    @Test
    @DisplayName("HU-44 CA1 y HU-45 CA1: crea un trabajo con su foto y aparece en la revista al publicarlo y prenderla")
    void crearTrabajo() throws Exception {
        String foto = subirImagen(admin, "demo");
        String cuerpo = trabajo("Low Fade", true, fotos(foto, "principal"))
                .replace("\"servicioId\": null", "\"servicioId\": \"" + corteId + "\"")
                .replace("\"profesionalId\": null", "\"profesionalId\": \"" + anaId + "\"");

        enviar(post("/api/admin/lookbook/trabajos"), admin, cuerpo)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("Low Fade"))
                .andExpect(jsonPath("$.orden").value(1))
                .andExpect(jsonPath("$.servicioId").value(corteId.toString()))
                .andExpect(jsonPath("$.demo").value(false))
                .andExpect(jsonPath("$.fotos[0].url").value(foto))
                .andExpect(jsonPath("$.fotos[0].encuadreX").value(40));
        enviar(put("/api/admin/lookbook"), admin, revista("urban_dark", "null", "null")).andExpect(status().isOk());

        mockMvc.perform(get("/api/publico/lookbook").header(HttpHeaders.HOST, "demo.localhost"))
                .andExpect(jsonPath("$.trabajos[0].nombre").value("Low Fade"))
                .andExpect(jsonPath("$.trabajos[0].servicio.precio").value(8000))
                .andExpect(jsonPath("$.trabajos[0].profesional").value("Ana"));
    }

    @Test
    @DisplayName("HU-44 CA4: un servicio, profesional o trabajo de otro local da 404, aunque se mande su id")
    void relacionesDeOtroLocal() throws Exception {
        UUID servicioAjeno = jdbc.queryForObject("""
                INSERT INTO servicio (local_id, nombre, duracion_min, precio) VALUES (?, 'Color', 60, 20000) RETURNING id
                """, UUID.class, otraId);
        UUID profesionalAjeno = jdbc.queryForObject(
                "INSERT INTO profesional (local_id, nombre) VALUES (?, 'Bruno') RETURNING id", UUID.class, otraId);
        String trabajoAjeno = idDe(enviar(post("/api/admin/lookbook/trabajos"), adminDeOtra,
                trabajo("Melena", false, "[]"), "otra"));

        enviar(post("/api/admin/lookbook/trabajos"), admin,
                trabajo("Low Fade", false, "[]").replace("\"servicioId\": null", "\"servicioId\": \"" + servicioAjeno + "\""))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.codigo").value("SERVICIO_NO_ENCONTRADO"));
        enviar(post("/api/admin/lookbook/trabajos"), admin,
                trabajo("Low Fade", false, "[]").replace("\"profesionalId\": null", "\"profesionalId\": \"" + profesionalAjeno + "\""))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.codigo").value("PROFESIONAL_NO_ENCONTRADO"));
        enviar(put("/api/admin/lookbook/trabajos/" + trabajoAjeno), admin, trabajo("Mío", false, "[]"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.codigo").value("TRABAJO_NO_ENCONTRADO"));
        enviar(delete("/api/admin/lookbook/trabajos/" + trabajoAjeno), admin, "")
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.codigo").value("TRABAJO_NO_ENCONTRADO"));
        enviar(post("/api/admin/lookbook/trabajos/" + trabajoAjeno + "/duplicar"), admin, "")
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.codigo").value("TRABAJO_NO_ENCONTRADO"));
        enviar(get("/api/admin/lookbook/trabajos"), admin, "").andExpect(jsonPath("$", hasSize(0)));
        assertThat(jdbc.queryForObject("SELECT nombre FROM trabajo", String.class)).isEqualTo("Melena");
    }

    @Test
    @DisplayName("HU-45 CA1 y CA3: fotos inválidas (de otro local, externas, repetidas, sin principal, de más) se rechazan")
    void fotosInvalidas() throws Exception {
        String mia = subirImagen(admin, "demo");
        String otraMia = subirImagen(admin, "demo");
        String deOtra = subirImagen(adminDeOtra, "otra");

        for (String fotos : new String[] {fotos(deOtra, "principal"), fotos("https://otro.sitio/f.webp", "principal"),
                fotos("/lookbook-demo/low-fade.webp", "principal"), fotos(mia, "principal", mia, "extra"),
                fotos(mia, "extra"), fotos(mia, "principal", otraMia, "principal")}) {
            enviar(post("/api/admin/lookbook/trabajos"), admin, trabajo("Low Fade", false, fotos))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errores[0].campo").value("fotos"));
        }
        String cinco = fotos(mia, "principal", subirImagen(admin, "demo"), "extra", subirImagen(admin, "demo"), "extra",
                subirImagen(admin, "demo"), "extra", subirImagen(admin, "demo"), "extra");
        enviar(post("/api/admin/lookbook/trabajos"), admin, trabajo("Low Fade", false, cinco))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("LIMITE_ALCANZADO"));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM trabajo", Integer.class)).isZero();
    }

    @Test
    @DisplayName("HU-40/41: no se publica un trabajo sin foto principal, ni un antes y después sin las dos fotos")
    void reglasParaPublicar() throws Exception {
        enviar(post("/api/admin/lookbook/trabajos"), admin, trabajo("Low Fade", true, "[]"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("fotos"));
        String foto = subirImagen(admin, "demo");
        enviar(post("/api/admin/lookbook/trabajos"), admin,
                trabajo("Low Fade", false, fotos(foto, "principal")).replace("\"automatica\"", "\"antes_despues\""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("composicion"));

        enviar(post("/api/admin/lookbook/trabajos"), admin, trabajo("Borrador", false, "[]")).andExpect(status().isCreated());
    }

    @Test
    @DisplayName("HU-45 CA6: al sacar una foto o borrar el trabajo, sus imágenes se borran de la base")
    void borrarFotosYTrabajo() throws Exception {
        String principal = subirImagen(admin, "demo");
        String extra = subirImagen(admin, "demo");
        String id = idDe(enviar(post("/api/admin/lookbook/trabajos"), admin,
                trabajo("Mullet", true, fotos(principal, "principal", extra, "extra"))));

        enviar(put("/api/admin/lookbook/trabajos/" + id), admin, trabajo("Mullet", true, fotos(principal, "principal")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fotos", hasSize(1)));
        assertThat(existeImagen(extra)).isFalse();
        assertThat(existeImagen(principal)).isTrue();

        enviar(delete("/api/admin/lookbook/trabajos/" + id), admin, "").andExpect(status().isNoContent());
        assertThat(existeImagen(principal)).isFalse();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM trabajo_foto", Integer.class)).isZero();
    }

    @Test
    @DisplayName("HU-43 CA2: si un turno eligió el trabajo, al borrarlo el turno conserva el nombre y la foto")
    void borrarTrabajoElegidoEnUnTurno() throws Exception {
        String foto = subirImagen(admin, "demo");
        String id = idDe(enviar(post("/api/admin/lookbook/trabajos"), admin, trabajo("French Crop", true, fotos(foto, "principal"))));
        UUID cliente = jdbc.queryForObject("INSERT INTO cliente (local_id, nombre) VALUES (?, 'Lucía') RETURNING id", UUID.class, demoId);
        jdbc.update("""
                INSERT INTO turno (local_id, profesional_id, cliente_id, tipo, estado, inicio, fin, ocupado_hasta,
                                   trabajo_id, estilo_nombre, estilo_foto_url)
                VALUES (?, ?, ?, 'reserva', 'confirmado', '2026-12-22T10:00-03:00', '2026-12-22T10:30-03:00',
                        '2026-12-22T10:30-03:00', ?::uuid, 'French Crop', ?)
                """, demoId, anaId, cliente, id, foto);

        enviar(delete("/api/admin/lookbook/trabajos/" + id), admin, "").andExpect(status().isNoContent());

        assertThat(existeImagen(foto)).isTrue();
        assertThat(jdbc.queryForMap("SELECT trabajo_id, estilo_nombre FROM turno"))
                .containsEntry("trabajo_id", null).containsEntry("estilo_nombre", "French Crop");
    }

    @Test
    @DisplayName("HU-44 CA1: duplicar deja una copia oculta y al final con las mismas fotos; borrar una no borra la otra")
    void duplicar() throws Exception {
        String foto = subirImagen(admin, "demo");
        String original = idDe(enviar(post("/api/admin/lookbook/trabajos"), admin, trabajo("Taper Fade", true, fotos(foto, "principal"))));

        enviar(post("/api/admin/lookbook/trabajos/" + original + "/duplicar"), admin, "")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("Taper Fade (copia)"))
                .andExpect(jsonPath("$.publicado").value(false))
                .andExpect(jsonPath("$.orden").value(2))
                .andExpect(jsonPath("$.fotos[0].url").value(foto));

        enviar(delete("/api/admin/lookbook/trabajos/" + original), admin, "").andExpect(status().isNoContent());
        assertThat(existeImagen(foto)).isTrue();
    }

    @Test
    @DisplayName("HU-44 CA3: reordenar cambia el orden del panel y de la revista; tiene que venir la lista completa")
    void ordenar() throws Exception {
        String foto = subirImagen(admin, "demo");
        String a = idDe(enviar(post("/api/admin/lookbook/trabajos"), admin, trabajo("Low Fade", true, fotos(foto, "principal"))));
        String b = idDe(enviar(post("/api/admin/lookbook/trabajos"), admin, trabajo("Mullet", true, fotos(foto, "principal"))));
        enviar(put("/api/admin/lookbook"), admin, revista("urban_dark", "null", "null"));

        enviar(post("/api/admin/lookbook/trabajos/orden"), admin, "{\"ids\": [\"" + b + "\"]}")
                .andExpect(status().isBadRequest());
        enviar(post("/api/admin/lookbook/trabajos/orden"), admin, "{\"ids\": [\"" + b + "\", \"" + a + "\"]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].nombre", contains("Mullet", "Low Fade")));
        mockMvc.perform(get("/api/publico/lookbook").header(HttpHeaders.HOST, "demo.localhost"))
                .andExpect(jsonPath("$.trabajos[*].nombre", contains("Mullet", "Low Fade")));
    }

    @Test
    @DisplayName("HU-44 CA6: al llegar al máximo de trabajos, crear o duplicar da LIMITE_ALCANZADO")
    void limiteDeTrabajos() throws Exception {
        jdbc.update("""
                INSERT INTO trabajo (local_id, nombre, creado_en, actualizado_en)
                SELECT ?, 'Trabajo ' || n, now(), now() FROM generate_series(1, 60) n
                """, demoId);
        String uno = jdbc.queryForObject("SELECT id::text FROM trabajo LIMIT 1", String.class);

        enviar(post("/api/admin/lookbook/trabajos"), admin, trabajo("Uno más", false, "[]"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("LIMITE_ALCANZADO"));
        enviar(post("/api/admin/lookbook/trabajos/" + uno + "/duplicar"), admin, "")
                .andExpect(status().isConflict());
    }

    // ---- Ayudas ----

    private static String revista(String estilo, String portada, String color) {
        return """
                {"activo": true, "nombre": "EDICIÓN DE VERANO", "titulo": "Encontrá tu próximo estilo.", "subtitulo": " ",
                 "edicion": "VOL. 01", "lema": null, "portadaUrl": %s, "estilo": "%s", "colorPrincipal": %s,
                 "colorFondo": null, "colorTexto": null, "textoContraportada": "Tu próximo estilo empieza acá."}
                """.formatted(portada, estilo, color);
    }

    private static String trabajo(String nombre, boolean publicado, String fotos) {
        return """
                {"nombre": "%s", "descripcion": "Degradé bajo", "categoriaId": null, "profesionalId": null,
                 "servicioId": null, "composicion": "automatica", "publicado": %s, "destacado": false, "fotos": %s}
                """.formatted(nombre, publicado, fotos);
    }

    // Pares url, papel.
    private static String fotos(String... urlYPapel) {
        StringBuilder json = new StringBuilder("[");
        for (int i = 0; i < urlYPapel.length; i += 2) {
            json.append(i == 0 ? "" : ", ").append("""
                    {"url": "%s", "papel": "%s", "encuadreX": 40, "encuadreY": 50, "textoAlternativo": null}
                    """.formatted(urlYPapel[i], urlYPapel[i + 1]).trim());
        }
        return json.append("]").toString();
    }

    private String subirImagen(Cookie sesion, String subdominio) throws Exception {
        String respuesta = mockMvc.perform(multipart("/api/admin/imagenes")
                        .file(new MockMultipartFile("archivo", "foto.png", "image/png", PNG))
                        .header(HttpHeaders.HOST, subdominio + ".localhost").cookie(sesion).with(PanelDeTest.conCsrf()))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(respuesta, "$.url");
    }

    private boolean existeImagen(String url) {
        UUID id = UUID.fromString(url.substring(url.lastIndexOf('/') + 1));
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM imagen WHERE id = ?)", Boolean.class, id));
    }

    private static String idDe(ResultActions resultado) throws Exception {
        return JsonPath.read(resultado.andReturn().getResponse().getContentAsString(), "$.id");
    }

    private ResultActions enviar(MockHttpServletRequestBuilder pedido, Cookie sesion, String cuerpo) throws Exception {
        return enviar(pedido, sesion, cuerpo, "demo");
    }

    private ResultActions enviar(MockHttpServletRequestBuilder pedido, Cookie sesion, String cuerpo, String subdominio)
            throws Exception {
        if (!cuerpo.isEmpty()) {
            pedido.contentType(MediaType.APPLICATION_JSON).content(cuerpo);
        }
        return mockMvc.perform(pedido.header(HttpHeaders.HOST, subdominio + ".localhost").cookie(sesion)
                .with(PanelDeTest.conCsrf()));
    }

    // Un "archivo" de ese tamaño que empieza con la firma dada (lo que mira la API para saber el tipo).
    private static byte[] conFirma(int tamanio, int... firma) {
        byte[] datos = new byte[tamanio];
        Arrays.fill(datos, (byte) 7);
        for (int i = 0; i < firma.length; i++) {
            datos[i] = (byte) firma[i];
        }
        return datos;
    }
}
