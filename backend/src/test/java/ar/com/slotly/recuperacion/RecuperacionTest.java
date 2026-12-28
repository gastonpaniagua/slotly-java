package ar.com.slotly.recuperacion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import jakarta.servlet.http.Cookie;

import ar.com.slotly.BaseDeTest;
import ar.com.slotly.IntegrationTest;
import ar.com.slotly.MailsEnviadosDeTest;
import ar.com.slotly.RelojDeTest;
import ar.com.slotly.panel.PanelDeTest;
import ar.com.slotly.seguridad.IntentosDeIngreso;
import ar.com.slotly.seguridad.LimiteDePedidos;

// HU-54: "Olvidé mi contraseña" contra la app completa, con un envío de mails de mentira.
@IntegrationTest
@ExtendWith(OutputCaptureExtension.class)
class RecuperacionTest {

    private static final Instant AHORA = Instant.parse("2026-11-16T12:00:00Z");
    private static final String DUENIO = "duenio@demo.com";
    private static final String CLAVE = "clave-olvidada";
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

    @Autowired
    MailsEnviadosDeTest mails;

    @Autowired
    TrabajoDeRecuperacion trabajo;

    UUID demo;

    @BeforeEach
    void preparar() {
        reloj.fijar(AHORA);
        intentos.reiniciar();
        limite.reiniciar();
        mails.reiniciar();
        BaseDeTest.vaciar(jdbc);
        demo = crearLocal("Barbería Demo", "demo");
        crearUsuario(demo, DUENIO, CLAVE, "admin", null);
    }

    @Test
    @DisplayName("HU-54 CA1: el dueño pide el link, le llega un mail del local y con él entra con la contraseña nueva")
    void recupera() throws Exception {
        pedir(" Duenio@Demo.com ").andExpect(status().isAccepted());
        assertThat(mails.enviados()).isEmpty();   // sale después, por el trabajo
        assertThat(trabajo.enviarPendientes()).isEqualTo(1);

        assertThat(mails.enviados()).singleElement().satisfies(mail -> {
            assertThat(mail.de()).isEqualTo("Barbería Demo");
            assertThat(mail.para()).isEqualTo(DUENIO);
            assertThat(mail.asunto()).isEqualTo("Recuperar tu contraseña de Barbería Demo");
            assertThat(mail.texto()).contains("Vence en 30 minutos", "http://demo.localhost:5173/restablecer#t=");
        });

        cambiar("demo", token(0), NUEVA).andExpect(status().isNoContent());
        ingresar(DUENIO, NUEVA).andExpect(status().isOk());
        ingresar(DUENIO, CLAVE).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("HU-54 CA2: la respuesta es la misma exista o no la cuenta; a un usuario dado de baja no le llega nada")
    void noDelataMails() throws Exception {
        crearUsuario(demo, "baja@demo.com", CLAVE, "admin", null);
        jdbc.update("UPDATE usuario SET activo = false WHERE email = 'baja@demo.com'");

        for (String email : List.of(DUENIO, "nadie@demo.com", "baja@demo.com")) {
            pedir(email).andExpect(status().isAccepted()).andExpect(content().string(""));
        }
        trabajo.enviarPendientes();

        assertThat(mails.enviados()).extracting(m -> m.para()).containsExactly(DUENIO);
    }

    @Test
    @DisplayName("HU-54 CA2: si lo dan de baja antes de que salga el mail, no sale")
    void bajaAntesDelEnvio() throws Exception {
        pedir(DUENIO);
        jdbc.update("UPDATE usuario SET activo = false");
        trabajo.enviarPendientes();

        assertThat(mails.enviados()).isEmpty();
        assertThat(estados()).containsExactly("anulada");
    }

    @Test
    @DisplayName("HU-54 CA3: el link vence a los 30 minutos")
    void vence() throws Exception {
        String token = pedirYRecibir();

        reloj.fijar(AHORA.plus(Duration.ofMinutes(30)));
        cambiar("demo", token, NUEVA).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("LINK_INVALIDO"));
        reloj.fijar(AHORA.plus(Duration.ofMinutes(30)).minusSeconds(1));
        cambiar("demo", token, NUEVA).andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("HU-54 CA3: el link sirve una sola vez, y al usarlo se anulan los otros")
    void unaSolaVez() throws Exception {
        pedir(DUENIO);
        pedir(DUENIO);
        trabajo.enviarPendientes();
        pedir(DUENIO);   // todavía sin mandar

        cambiar("demo", token(0), NUEVA).andExpect(status().isNoContent());

        for (int i = 0; i < 2; i++) {
            cambiar("demo", token(i), "otra-clave-nueva").andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.codigo").value("LINK_INVALIDO"));
        }
        trabajo.enviarPendientes();
        assertThat(mails.enviados()).hasSize(2);
        ingresar(DUENIO, NUEVA).andExpect(status().isOk());
    }

    @Test
    @DisplayName("HU-54 CA3: el mismo link usado dos veces a la vez cambia la contraseña una sola vez")
    void dosALaVez() throws Exception {
        String token = pedirYRecibir();
        Callable<Integer> uso = () -> cambiar("demo", token, NUEVA).andReturn().getResponse().getStatus();
        try (ExecutorService hilos = Executors.newFixedThreadPool(2)) {
            Future<Integer> uno = hilos.submit(uso);
            Future<Integer> dos = hilos.submit(uso);
            assertThat(List.of(uno.get(), dos.get())).containsExactlyInAnyOrder(204, 400);
        }
    }

    @Test
    @DisplayName("HU-54 CA4: hasta 3 mails por hora por cuenta; el cuarto pedido responde igual y no manda nada")
    void topePorHora() throws Exception {
        for (int i = 0; i < 4; i++) {
            pedir(DUENIO).andExpect(status().isAccepted()).andExpect(content().string(""));
        }
        trabajo.enviarPendientes();
        assertThat(mails.enviados()).hasSize(RecuperacionService.MAXIMO_POR_HORA);

        reloj.fijar(AHORA.plus(Duration.ofHours(1)));
        pedir(DUENIO);
        trabajo.enviarPendientes();
        assertThat(mails.enviados()).hasSize(4);
    }

    @Test
    @DisplayName("HU-54 CA4: pedir y usar links también pasa por el límite por IP")
    void limitePorIp() throws Exception {
        for (int i = 0; i < LimiteDePedidos.MAXIMO_POR_MINUTO; i++) {
            cambiar("demo", "inventado-" + i, NUEVA).andExpect(status().isBadRequest());
        }
        cambiar("demo", "inventado", NUEVA).andExpect(status().isTooManyRequests());
        pedir(DUENIO).andExpect(status().isTooManyRequests());
    }

    @Test
    @DisplayName("HU-54 CA5: la nueva tiene entre 8 y 200 caracteres; un error ahí no gasta el link")
    void nuevaInvalida() throws Exception {
        String token = pedirYRecibir();

        for (String nueva : new String[] {"", "1234567", "x".repeat(201)}) {
            cambiar("demo", token, nueva).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errores[0].campo").value("nueva"));
        }
        cambiar("demo", token, NUEVA).andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("HU-54 CA6: al cambiarla se cierran todas sus sesiones y se levanta el bloqueo del ingreso")
    void cierraSesionesYDesbloquea() throws Exception {
        crearUsuario(demo, "otro@demo.com", CLAVE, "admin", null);
        Cookie suya = PanelDeTest.ingresar(mockMvc, "demo", DUENIO, CLAVE);
        Cookie ajena = PanelDeTest.ingresar(mockMvc, "demo", "otro@demo.com", CLAVE);
        for (int i = 0; i < IntentosDeIngreso.MAXIMO_FALLOS; i++) {
            ingresar(DUENIO, "no-me-acuerdo").andExpect(status().isUnauthorized());
        }
        limite.reiniciar();

        cambiar("demo", pedirYRecibir(), NUEVA).andExpect(status().isNoContent());

        yo(suya).andExpect(status().isUnauthorized());
        yo(ajena).andExpect(status().isOk());
        ingresar(DUENIO, NUEVA).andExpect(status().isOk());
    }

    @Test
    @DisplayName("HU-54 CA6: cambiarla desde Mi cuenta o desde Profesionales anula los links ya mandados")
    void otrosCambiosAnulanElLink() throws Exception {
        UUID carla = jdbc.queryForObject("INSERT INTO profesional (local_id, nombre) VALUES (?, 'Carla') RETURNING id",
                UUID.class, demo);
        crearUsuario(demo, "carla@demo.com", CLAVE, "profesional", carla);
        pedir(DUENIO);
        pedir("carla@demo.com");
        trabajo.enviarPendientes();
        assertThat(mails.enviados()).hasSize(2);
        Cookie admin = PanelDeTest.ingresar(mockMvc, "demo", DUENIO, CLAVE);

        mockMvc.perform(post("/api/admin/profesionales/" + carla + "/contrasena").header(HttpHeaders.HOST, "demo.localhost")
                .contentType(MediaType.APPLICATION_JSON).content("{\"nueva\": \"" + NUEVA + "\"}")
                .cookie(admin).with(PanelDeTest.conCsrf())).andExpect(status().isNoContent());
        mockMvc.perform(post("/api/panel/cuenta/contrasena").header(HttpHeaders.HOST, "demo.localhost")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"actual\": \"" + CLAVE + "\", \"nueva\": \"" + NUEVA + "\"}")
                .cookie(admin).with(PanelDeTest.conCsrf())).andExpect(status().isNoContent());

        cambiar("demo", token(0), "otra-clave-nueva").andExpect(status().isBadRequest());
        cambiar("demo", token(1), "otra-clave-nueva").andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("HU-54 CA7: con el mismo mail en dos locales, el link es del local donde se pidió y no sirve en el otro")
    void otroLocal() throws Exception {
        crearUsuario(crearLocal("Otra", "otra"), DUENIO, CLAVE, "admin", null);
        String token = pedirYRecibir();

        cambiar("otra", token, NUEVA).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("LINK_INVALIDO"));
        cambiar("demo", token, NUEVA).andExpect(status().isNoContent());
        assertThat(encoder.matches(CLAVE, jdbc.queryForObject("""
                SELECT u.password_hash FROM usuario u JOIN local l ON l.id = u.local_id WHERE l.subdominio = 'otra'
                """, String.class))).isTrue();
    }

    @Test
    @DisplayName("HU-54 CA8: sin mail configurado no se ofrece y la API lo rechaza")
    void sinMail() throws Exception {
        disponible(true);
        mails.sinConfigurar();
        disponible(false);

        pedir(DUENIO).andExpect(status().isConflict()).andExpect(jsonPath("$.codigo").value("RECUPERACION_NO_DISPONIBLE"));
        cambiar("demo", "x", NUEVA).andExpect(status().isConflict());
        assertThat(estados()).isEmpty();
    }

    @Test
    @DisplayName("HU-54: si el mail falla reintenta a los 1, 5 y 15 minutos, y los 30 del link corren desde que sale")
    void reintentos() throws Exception {
        pedir(DUENIO);
        mails.fallarLosProximos(3);
        Instant momento = AHORA;
        trabajo.enviarPendientes();
        for (int minutos : new int[] {1, 5, 15}) {
            assertThat(mails.enviados()).isEmpty();
            reloj.fijar(momento.plus(Duration.ofMinutes(minutos)).minusSeconds(1));
            assertThat(trabajo.enviarPendientes()).isZero();
            momento = momento.plus(Duration.ofMinutes(minutos));
            reloj.fijar(momento);
            assertThat(trabajo.enviarPendientes()).isEqualTo(1);
        }

        assertThat(mails.enviados()).hasSize(1);
        reloj.fijar(momento.plus(Duration.ofMinutes(29)));
        cambiar("demo", token(0), NUEVA).andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("HU-54: después de 4 fallos queda fallida, y el log no lleva el mail de la persona")
    void falla(CapturedOutput salida) throws Exception {
        pedir(DUENIO);
        mails.fallarLosProximos(4);
        for (int minutos : new int[] {0, 1, 6, 21, 60}) {
            reloj.fijar(AHORA.plus(Duration.ofMinutes(minutos)));
            trabajo.enviarPendientes();
        }

        assertThat(mails.enviados()).isEmpty();
        assertThat(estados()).containsExactly("fallida");
        assertThat(salida.getAll()).contains("(intento 4): IllegalStateException").doesNotContain(DUENIO);
    }

    @Test
    @DisplayName("HU-54: en la base queda solo el hash del link, y las filas se borran al día siguiente")
    void soloElHash() throws Exception {
        String token = pedirYRecibir();

        String hash = jdbc.queryForObject("SELECT token_hash FROM recuperacion_contrasena", String.class);
        assertThat(hash).hasSize(64).isNotEqualTo(token);
        assertThat(jdbc.queryForObject("SELECT r::text FROM recuperacion_contrasena r", String.class)).doesNotContain(token);

        reloj.fijar(AHORA.plus(Duration.ofDays(1)).plusSeconds(1));
        trabajo.enviarPendientes();
        assertThat(estados()).isEmpty();
    }

    @Test
    @DisplayName("HU-54: un mail mal escrito se avisa, y sin el token CSRF no se puede")
    void pedidoInvalido() throws Exception {
        pedir("no-es-un-mail").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("email"));
        mockMvc.perform(post("/api/panel/recuperacion").header(HttpHeaders.HOST, "demo.localhost")
                .contentType(MediaType.APPLICATION_JSON).content("{\"email\": \"" + DUENIO + "\"}"))
                .andExpect(status().isForbidden());
    }

    private String pedirYRecibir() throws Exception {
        pedir(DUENIO).andExpect(status().isAccepted());
        trabajo.enviarPendientes();
        return token(mails.enviados().size() - 1);
    }

    // El token del link que llegó en ese mail.
    private String token(int mail) {
        return mails.enviados().get(mail).texto().replaceAll("(?s).*#t=(\\S+).*", "$1");
    }

    private ResultActions pedir(String email) throws Exception {
        return enviar("demo", "/api/panel/recuperacion", "{\"email\": \"" + email + "\"}");
    }

    private ResultActions cambiar(String subdominio, String token, String nueva) throws Exception {
        return enviar(subdominio, "/api/panel/recuperacion/contrasena",
                "{\"token\": \"" + token + "\", \"nueva\": \"" + nueva + "\"}");
    }

    private ResultActions ingresar(String email, String clave) throws Exception {
        return enviar("demo", "/api/panel/ingresar", "{\"email\": \"" + email + "\", \"password\": \"" + clave + "\"}");
    }

    private ResultActions enviar(String subdominio, String ruta, String cuerpo) throws Exception {
        return mockMvc.perform(post(ruta).header(HttpHeaders.HOST, subdominio + ".localhost")
                .contentType(MediaType.APPLICATION_JSON).content(cuerpo).with(PanelDeTest.conCsrf()));
    }

    private ResultActions yo(Cookie sesion) throws Exception {
        return mockMvc.perform(get("/api/panel/yo").header(HttpHeaders.HOST, "demo.localhost").cookie(sesion));
    }

    private void disponible(boolean esperado) throws Exception {
        mockMvc.perform(get("/api/panel/recuperacion").header(HttpHeaders.HOST, "demo.localhost"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.disponible").value(esperado));
    }

    private List<String> estados() {
        return jdbc.queryForList("SELECT estado FROM recuperacion_contrasena", String.class);
    }

    private UUID crearLocal(String nombre, String subdominio) {
        return jdbc.queryForObject("INSERT INTO local (nombre, subdominio) VALUES (?, ?) RETURNING id", UUID.class,
                nombre, subdominio);
    }

    private void crearUsuario(UUID local, String email, String clave, String rol, UUID profesional) {
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol, profesional_id) VALUES (?, ?, ?, ?, ?)",
                local, email, encoder.encode(clave), rol, profesional);
    }
}
