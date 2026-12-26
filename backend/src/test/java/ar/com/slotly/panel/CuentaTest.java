package ar.com.slotly.panel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import jakarta.servlet.http.Cookie;

import ar.com.slotly.BaseDeTest;
import ar.com.slotly.IntegrationTest;
import ar.com.slotly.RelojDeTest;
import ar.com.slotly.seguridad.IntentosDeIngreso;
import ar.com.slotly.seguridad.LimiteDePedidos;

// HU-52: cambiar la propia contraseña desde "Mi cuenta", contra la app completa.
@IntegrationTest
class CuentaTest {

    private static final Instant AHORA = Instant.parse("2026-11-16T12:00:00Z");
    private static final String ANA = "ana@demo.com";
    private static final String DUENIO = "duenio@demo.com";
    private static final String CLAVE = "clave-de-ana";
    private static final String CLAVE_DEL_DUENIO = "clave-del-duenio";
    private static final String NUEVA = "una-clave-nueva";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    RelojDeTest reloj;

    @Autowired
    IntentosDeIngreso intentos;

    @Autowired
    LimiteDePedidos limite;

    @Autowired
    PasswordEncoder encoder;

    @BeforeEach
    void preparar() {
        reloj.fijar(AHORA);
        intentos.reiniciar();
        limite.reiniciar();
        BaseDeTest.vaciar(jdbc);
        UUID demo = jdbc.queryForObject("INSERT INTO local (nombre, subdominio) VALUES ('Demo', 'demo') RETURNING id",
                UUID.class);
        UUID ana = jdbc.queryForObject("INSERT INTO profesional (local_id, nombre) VALUES (?, 'Ana') RETURNING id",
                UUID.class, demo);
        crearUsuario(demo, ANA, CLAVE, "profesional", ana);
        crearUsuario(demo, DUENIO, CLAVE_DEL_DUENIO, "admin", null);
    }

    @Test
    @DisplayName("HU-52 CA1: un profesional y un admin cambian la suya; entra la nueva y la anterior ya no")
    void cambia() throws Exception {
        cambiar(entrar(ANA, CLAVE), CLAVE, NUEVA).andExpect(status().isNoContent());
        cambiar(entrar(DUENIO, CLAVE_DEL_DUENIO), CLAVE_DEL_DUENIO, "otra-clave-nueva").andExpect(status().isNoContent());

        ingresar(ANA, NUEVA).andExpect(status().isOk());
        ingresar(ANA, CLAVE).andExpect(status().isUnauthorized());
        ingresar(DUENIO, "otra-clave-nueva").andExpect(status().isOk());
        ingresar(DUENIO, CLAVE_DEL_DUENIO).andExpect(status().isUnauthorized());
        assertThat(jdbc.queryForList("SELECT password_hash FROM usuario", String.class))
                .allSatisfy(hash -> assertThat(hash).startsWith("$argon2id$"));
    }

    @Test
    @DisplayName("HU-52 CA2: con la contraseña actual mal no cambia nada y la sesión sigue abierta")
    void actualIncorrecta() throws Exception {
        Cookie sesion = entrar(ANA, CLAVE);

        cambiar(sesion, "no-es-esta", NUEVA)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("VALIDACION"))
                .andExpect(jsonPath("$.errores[0].campo").value("actual"));

        yo(sesion).andExpect(status().isOk());
        ingresar(ANA, CLAVE).andExpect(status().isOk());
    }

    @Test
    @DisplayName("HU-52 CA3: 5 fallos frenan el cambio 15 minutos, sin bloquear el ingreso")
    void bloqueoPorFallos() throws Exception {
        Cookie sesion = entrar(ANA, CLAVE);
        for (int i = 0; i < IntentosDeIngreso.MAXIMO_FALLOS; i++) {
            cambiar(sesion, "mal-" + i, NUEVA).andExpect(status().isBadRequest());
        }

        cambiar(sesion, CLAVE, NUEVA)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string(HttpHeaders.RETRY_AFTER, "900"))
                .andExpect(jsonPath("$.codigo").value("DEMASIADOS_INTENTOS"));
        ingresar(ANA, CLAVE).andExpect(status().isOk());

        reloj.fijar(AHORA.plusSeconds(15 * 60));
        cambiar(sesion, CLAVE, NUEVA).andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("HU-52 CA4: la nueva tiene que tener entre 8 y 200 caracteres y ser distinta de la actual")
    void nuevaInvalida() throws Exception {
        Cookie sesion = entrar(ANA, CLAVE);

        for (String nueva : new String[] {"", "1234567", "x".repeat(201), CLAVE}) {
            cambiar(sesion, CLAVE, nueva)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errores[0].campo").value("nueva"));
        }
        cambiar(sesion, CLAVE, "12345678").andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("HU-52 CA5: cierra las otras sesiones del usuario; la que hizo el cambio sigue, con otro id")
    void cierraLasOtrasSesiones() throws Exception {
        Cookie celular = entrar(ANA, CLAVE);
        Cookie compu = entrar(ANA, CLAVE);
        Cookie duenio = entrar(DUENIO, CLAVE_DEL_DUENIO);

        Cookie renovada = PanelDeTest.sesionDe(
                cambiar(compu, CLAVE, NUEVA).andExpect(status().isNoContent()).andReturn());

        yo(renovada).andExpect(status().isOk()).andExpect(jsonPath("$.email").value(ANA));
        yo(celular).andExpect(status().isUnauthorized());
        yo(compu).andExpect(status().isUnauthorized());
        yo(duenio).andExpect(status().isOk());
    }

    @Test
    @DisplayName("HU-52: sin sesión, en otro local o sin el token CSRF no se puede")
    void sinPermiso() throws Exception {
        jdbc.update("INSERT INTO local (nombre, subdominio) VALUES ('Otra', 'otra')");
        Cookie sesion = entrar(ANA, CLAVE);

        mockMvc.perform(pedidoDeCambio("demo", CLAVE, NUEVA).with(PanelDeTest.conCsrf()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(pedidoDeCambio("otra", CLAVE, NUEVA).cookie(sesion).with(PanelDeTest.conCsrf()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(pedidoDeCambio("demo", CLAVE, NUEVA).cookie(sesion)).andExpect(status().isForbidden());

        ingresar(ANA, CLAVE).andExpect(status().isOk());
    }

    @Test
    @DisplayName("HU-52: fuera de la demo, la cuenta dice que se puede cambiar")
    void cuenta() throws Exception {
        mockMvc.perform(get("/api/panel/cuenta").header(HttpHeaders.HOST, "demo.localhost").cookie(entrar(ANA, CLAVE)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(ANA))
                .andExpect(jsonPath("$.puedeCambiarContrasena").value(true));
    }

    private Cookie entrar(String email, String clave) throws Exception {
        return PanelDeTest.ingresar(mockMvc, "demo", email, clave);
    }

    private ResultActions ingresar(String email, String clave) throws Exception {
        return mockMvc.perform(post("/api/panel/ingresar")
                .header(HttpHeaders.HOST, "demo.localhost")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"" + email + "\", \"password\": \"" + clave + "\"}")
                .with(PanelDeTest.conCsrf()));
    }

    private ResultActions cambiar(Cookie sesion, String actual, String nueva) throws Exception {
        return mockMvc.perform(pedidoDeCambio("demo", actual, nueva).cookie(sesion).with(PanelDeTest.conCsrf()));
    }

    private static MockHttpServletRequestBuilder pedidoDeCambio(
            String subdominio, String actual, String nueva) {
        return post("/api/panel/cuenta/contrasena")
                .header(HttpHeaders.HOST, subdominio + ".localhost")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"actual\": \"" + actual + "\", \"nueva\": \"" + nueva + "\"}");
    }

    private ResultActions yo(Cookie sesion) throws Exception {
        return mockMvc.perform(get("/api/panel/yo").header(HttpHeaders.HOST, "demo.localhost").cookie(sesion));
    }

    private void crearUsuario(UUID local, String email, String clave, String rol, UUID profesional) {
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol, profesional_id) VALUES (?, ?, ?, ?, ?)",
                local, email, encoder.encode(clave), rol, profesional);
    }
}
