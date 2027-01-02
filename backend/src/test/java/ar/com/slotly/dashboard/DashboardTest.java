package ar.com.slotly.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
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

import jakarta.servlet.http.Cookie;

import ar.com.slotly.BaseDeTest;
import ar.com.slotly.IntegrationTest;
import ar.com.slotly.RelojDeTest;
import ar.com.slotly.panel.PanelDeTest;
import ar.com.slotly.seguridad.IntentosDeIngreso;

// Dashboard Pro contra la app completa y Postgres real.
@IntegrationTest
class DashboardTest {

    private static final String CLAVE = "clave";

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
    UUID brunoId;
    UUID corteId;
    UUID barbaId;
    UUID luciaId;
    Cookie admin;

    @BeforeEach
    void preparar() throws Exception {
        // Martes 17 a las 22:30 en Buenos Aires: en UTC ya es miércoles 18.
        reloj.fijar(Instant.parse("2026-11-18T01:30:00Z"));
        intentos.reiniciar();
        BaseDeTest.vaciar(jdbc);
        demoId = local("demo", "pro");
        corteId = servicio(demoId, "Corte");
        barbaId = servicio(demoId, "Barba");
        anaId = profesional(demoId, "Ana");
        brunoId = profesional(demoId, "Bruno");
        luciaId = cliente(demoId, "Lucía", "+5491123456789");
        admin = PanelDeTest.ingresar(mockMvc, "demo", "duenio@demo.com", CLAVE);
    }

    @Test
    @DisplayName("totales: completados y estimados aparte, faltas fuera de los ingresos, y un turno con dos servicios cuenta una vez")
    void totales() throws Exception {
        UUID doble = turno(anaId, luciaId, "2026-11-03T10:00", "completado", 8000);
        agregarServicio(doble, barbaId, 5000);
        turno(anaId, luciaId, "2026-11-04T10:00", "completado", 8000);
        turno(brunoId, luciaId, "2026-11-05T10:00", "ausente", 7000);
        turno(brunoId, luciaId, "2026-11-06T10:00", "confirmado", 6000);   // terminó y nadie lo marcó
        turno(brunoId, luciaId, "2026-11-28T10:00", "confirmado", 4000);   // todavía no pasó
        turno(brunoId, luciaId, "2026-11-07T10:00", "cancelado", 9000);
        bloqueo("2026-11-10T10:00");

        pedir("periodo=mes").andExpect(status().isOk())
                .andExpect(jsonPath("$.hoy").value("2026-11-17"))
                .andExpect(jsonPath("$.desde").value("2026-11-01"))
                .andExpect(jsonPath("$.hasta").value("2026-11-30"))
                .andExpect(jsonPath("$.totales.ingresosCompletados").value(21000))
                .andExpect(jsonPath("$.totales.ingresosEstimados").value(31000))
                .andExpect(jsonPath("$.totales.perdidoPorAusencias").value(7000))
                .andExpect(jsonPath("$.totales.turnos").value(5))
                .andExpect(jsonPath("$.totales.completados").value(2))
                .andExpect(jsonPath("$.totales.sinMarcar").value(1))
                .andExpect(jsonPath("$.totales.ausentismo").value(33.3))
                .andExpect(jsonPath("$.totales.cancelados").value(1))
                .andExpect(jsonPath("$.totales.cancelacion").value(16.7))
                .andExpect(jsonPath("$.totales.ticketPromedio").value(10500));
    }

    @Test
    @DisplayName("el día se corta en hora del local: un turno a las 23 del último día entra y el de las 0 del siguiente no")
    void bordesDelDia() throws Exception {
        turno(anaId, luciaId, "2026-11-17T00:00", "completado", 1000);
        turno(anaId, luciaId, "2026-11-17T23:00", "confirmado", 2000);
        turno(anaId, luciaId, "2026-11-18T00:00", "confirmado", 4000);
        turno(anaId, luciaId, "2026-11-16T23:00", "completado", 8000);

        pedir("periodo=hoy")
                .andExpect(jsonPath("$.totales.ingresosEstimados").value(3000))
                .andExpect(jsonPath("$.grafico", hasSize(1)))
                .andExpect(jsonPath("$.grafico[0].dia").value("2026-11-17"))
                .andExpect(jsonPath("$.grafico[0].turnos").value(2))
                .andExpect(jsonPath("$.demanda[*].hora", contains(0, 23)))
                .andExpect(jsonPath("$.demanda[0].diaSemana").value(2));
    }

    @Test
    @DisplayName("un período sin turnos da ceros y porcentajes vacíos, no un error")
    void vacio() throws Exception {
        pedir("periodo=semana").andExpect(status().isOk())
                .andExpect(jsonPath("$.totales.turnos").value(0))
                .andExpect(jsonPath("$.totales.ausentismo").value(nullValue()))
                .andExpect(jsonPath("$.totales.ticketPromedio").value(nullValue()))
                .andExpect(jsonPath("$.grafico", hasSize(7)))
                .andExpect(jsonPath("$.profesionales", hasSize(2)))
                .andExpect(jsonPath("$.servicios", hasSize(0)));
    }

    @Test
    @DisplayName("la comparación usa los mismos días transcurridos: ni lo que falta de este mes ni el resto del anterior")
    void comparacion() throws Exception {
        turno(anaId, luciaId, "2026-11-10T10:00", "completado", 9000);
        turno(anaId, luciaId, "2026-11-25T10:00", "confirmado", 9000);
        turno(anaId, luciaId, "2026-10-17T10:00", "completado", 6000);
        turno(anaId, luciaId, "2026-10-18T10:00", "completado", 5000);

        pedir("periodo=mes")
                .andExpect(jsonPath("$.totales.turnos").value(2))
                .andExpect(jsonPath("$.comparacion.hasta").value("2026-10-17"))
                .andExpect(jsonPath("$.comparacion.actual.turnos").value(1))
                .andExpect(jsonPath("$.comparacion.anterior.turnos").value(1))
                .andExpect(jsonPath("$.comparacion.anterior.ingresosCompletados").value(6000));
    }

    @Test
    @DisplayName("un día en curso se compara con el anterior hasta la misma hora")
    void comparacionALaMismaHora() throws Exception {
        reloj.fijar(Instant.parse("2026-11-17T14:00:00Z"));   // las 11 en Buenos Aires
        turno(anaId, luciaId, "2026-11-17T10:00", "completado", 1000);
        turno(anaId, luciaId, "2026-11-17T18:00", "confirmado", 2000);
        turno(anaId, luciaId, "2026-11-16T10:00", "completado", 4000);
        turno(anaId, luciaId, "2026-11-16T18:00", "completado", 8000);

        pedir("periodo=hoy")
                .andExpect(jsonPath("$.totales.turnos").value(2))
                .andExpect(jsonPath("$.comparacion.hastaAhora").value(true))
                .andExpect(jsonPath("$.comparacion.actual.ingresosEstimados").value(1000))
                .andExpect(jsonPath("$.comparacion.anterior.ingresosEstimados").value(4000));
        pedir("periodo=mes-pasado").andExpect(jsonPath("$.comparacion.hastaAhora").value(false));
    }

    @Test
    @DisplayName("sin marcar: lista los terminados de cualquier fecha, los últimos primero, y marcarlos los saca")
    void sinMarcar() throws Exception {
        UUID viejo = turno(anaId, luciaId, "2026-09-10T10:00", "confirmado", 8000);
        agregarServicio(viejo, barbaId, 5000);
        UUID deHoy = turno(brunoId, luciaId, "2026-11-17T10:00", "confirmado", 7000);
        turno(anaId, luciaId, "2026-11-17T22:15", "confirmado", 1000);   // en curso: todavía no terminó
        turno(anaId, luciaId, "2026-11-20T10:00", "confirmado", 1000);
        turno(anaId, luciaId, "2026-11-12T10:00", "completado", 1000);
        bloqueo("2026-11-10T10:00");

        pedir("periodo=hoy")
                .andExpect(jsonPath("$.totales.sinMarcar").value(1))
                .andExpect(jsonPath("$.sinMarcar.total").value(2))
                .andExpect(jsonPath("$.sinMarcar.turnos[*].id", contains(deHoy.toString(), viejo.toString())))
                .andExpect(jsonPath("$.sinMarcar.turnos[1].inicio").value("2026-09-10T10:00"))
                .andExpect(jsonPath("$.sinMarcar.turnos[1].clienteNombre").value("Lucía"))
                .andExpect(jsonPath("$.sinMarcar.turnos[1].profesionalNombre").value("Ana"))
                .andExpect(jsonPath("$.sinMarcar.turnos[1].servicios", hasSize(2)))
                .andExpect(jsonPath("$.sinMarcar.turnos[1].total").value(13000));

        asistencia(viejo);
        pedir("periodo=hoy").andExpect(jsonPath("$.sinMarcar.total").value(1));
    }

    @Test
    @DisplayName("un turno reprogramado no cuenta como cancelación")
    void reprogramado() throws Exception {
        UUID viejo = turno(anaId, luciaId, "2026-11-10T10:00", "cancelado", 8000);
        UUID nuevo = turno(anaId, luciaId, "2026-11-11T10:00", "completado", 8000);
        jdbc.update("UPDATE turno SET reprogramado_de_id = ? WHERE id = ?", viejo, nuevo);

        pedir("periodo=mes").andExpect(jsonPath("$.totales.cancelados").value(0));
    }

    @Test
    @DisplayName("clientes nuevos y recurrentes; los que no tienen teléfono no se cuentan")
    void clientes() throws Exception {
        UUID nuevo = cliente(demoId, "Diego", "+5491123456780");
        UUID sinTelefono = cliente(demoId, "Al paso", null);
        turno(anaId, luciaId, "2026-10-10T10:00", "completado", 8000);
        turno(anaId, luciaId, "2026-11-10T10:00", "completado", 8000);
        turno(anaId, nuevo, "2026-11-11T10:00", "completado", 8000);
        turno(anaId, nuevo, "2026-11-12T10:00", "completado", 8000);
        turno(anaId, sinTelefono, "2026-11-13T10:00", "completado", 8000);

        pedir("periodo=mes")
                .andExpect(jsonPath("$.clientes.nuevos").value(1))
                .andExpect(jsonPath("$.clientes.recurrentes").value(1));
    }

    @Test
    @DisplayName("ranking: los más pedidos primero, sin los cancelados")
    void ranking() throws Exception {
        agregarServicio(turno(anaId, luciaId, "2026-11-10T10:00", "completado", 8000), barbaId, 5000);
        turno(anaId, luciaId, "2026-11-11T10:00", "confirmado", 8000);
        turno(anaId, luciaId, "2026-11-12T10:00", "cancelado", 8000);

        pedir("periodo=mes")
                .andExpect(jsonPath("$.servicios[*].nombre", contains("Corte", "Barba")))
                .andExpect(jsonPath("$.servicios[0].cantidad").value(2))
                .andExpect(jsonPath("$.servicios[0].facturado").value(8000));
    }

    @Test
    @DisplayName("un rango largo se agrupa por semana y la suma de los puntos es el total")
    void porSemana() throws Exception {
        turno(anaId, luciaId, "2026-08-01T10:00", "completado", 1000);
        turno(anaId, luciaId, "2026-08-03T10:00", "completado", 2000);
        turno(anaId, luciaId, "2026-08-09T10:00", "completado", 4000);

        pedir("periodo=personalizado&desde=2026-08-01&hasta=2026-10-31")
                .andExpect(jsonPath("$.agrupacion").value("semana"))
                .andExpect(jsonPath("$.grafico[0].dia").value("2026-08-01"))   // sábado: la semana queda recortada
                .andExpect(jsonPath("$.grafico[0].ingresosCompletados").value(1000))
                .andExpect(jsonPath("$.grafico[1].dia").value("2026-08-03"))
                .andExpect(jsonPath("$.grafico[1].ingresosCompletados").value(6000));
    }

    @Test
    @DisplayName("comisión: al marcar 'vino' se copia la vigente; cambiarla después no toca ese turno")
    void comision() throws Exception {
        turno(anaId, luciaId, "2026-11-03T10:00", "completado", 1000);     // completado antes de definirla: se queda con la primera
        UUID turno = turno(anaId, luciaId, "2026-11-17T10:00", "confirmado", 10000);
        pedir("periodo=mes").andExpect(jsonPath("$.profesionales[0].comision").value(nullValue()));

        guardarComision(anaId, "40").andExpect(status().isNoContent());
        asistencia(turno);
        guardarComision(anaId, "50").andExpect(status().isNoContent());

        pedir("periodo=mes")
                .andExpect(jsonPath("$.profesionales[0].nombre").value("Ana"))
                .andExpect(jsonPath("$.profesionales[0].realizados").value(2))
                .andExpect(jsonPath("$.profesionales[0].facturado").value(11000))
                .andExpect(jsonPath("$.profesionales[0].comisionPct").value(50.0))
                .andExpect(jsonPath("$.profesionales[0].comision").value(4000 + 400))
                .andExpect(jsonPath("$.profesionales[1].comision").value(nullValue()));

        // Volver a marcar "vino" el mismo día no la cambia.
        asistencia(turno);
        assertThat(jdbc.queryForObject("SELECT comision_pct FROM turno WHERE id = ?", Integer.class, turno)).isEqualTo(40);

        guardarComision(anaId, "null").andExpect(status().isNoContent());
        guardarComision(anaId, "101").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("porcentaje"));
    }

    @Test
    @DisplayName("aislamiento: ni ve los turnos de otro local ni le cambia la comisión a su profesional")
    void otroLocal() throws Exception {
        UUID otraId = local("otra", "pro");
        UUID ajeno = profesional(otraId, "Ajeno");
        UUID turno = jdbc.queryForObject("""
                INSERT INTO turno (local_id, profesional_id, cliente_id, tipo, estado, inicio, fin, ocupado_hasta)
                VALUES (?, ?, ?, 'manual', 'completado', '2026-11-10T10:00-03:00', '2026-11-10T10:30-03:00', '2026-11-10T10:30-03:00')
                RETURNING id
                """, UUID.class, otraId, ajeno, cliente(otraId, "Otro", "+5491123456789"));
        jdbc.update("INSERT INTO turno_servicio (local_id, turno_id, servicio_id, duracion_min, precio) VALUES (?, ?, ?, 30, 999)",
                otraId, turno, servicio(otraId, "Corte"));

        pedir("periodo=mes")
                .andExpect(jsonPath("$.totales.turnos").value(0))
                .andExpect(jsonPath("$.clientes.nuevos").value(0))
                .andExpect(jsonPath("$.demanda", hasSize(0)))
                .andExpect(jsonPath("$.profesionales[*].nombre", contains("Ana", "Bruno")));
        guardarComision(ajeno, "10").andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("plan Base: el resumen sigue andando y los tres endpoints del dashboard dan 403 PLAN_INSUFICIENTE")
    void planBase() throws Exception {
        jdbc.update("UPDATE local SET plan = 'base' WHERE id = ?", demoId);

        mockMvc.perform(get("/api/admin/resumen").header(HttpHeaders.HOST, "demo.localhost").cookie(admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.plan").value("base"));
        pedir("periodo=mes").andExpect(status().isForbidden()).andExpect(jsonPath("$.codigo").value("PLAN_INSUFICIENTE"));
        csv("periodo=mes").andExpect(status().isForbidden()).andExpect(jsonPath("$.codigo").value("PLAN_INSUFICIENTE"));
        guardarComision(anaId, "40").andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("PLAN_INSUFICIENTE"));
    }

    @Test
    @DisplayName("un profesional no ve el dashboard, aunque el local sea Pro (403)")
    void profesionalNo() throws Exception {
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol, profesional_id) VALUES (?, 'ana@demo.com', ?, 'profesional', ?)",
                demoId, encoder.encode(CLAVE), anaId);
        admin = PanelDeTest.ingresar(mockMvc, "demo", "ana@demo.com", CLAVE);

        pedir("periodo=mes").andExpect(status().isForbidden()).andExpect(jsonPath("$.codigo").value("SIN_PERMISO"));
        csv("periodo=mes").andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("un rango al revés o una fecha que no existe dan 400, no un error del servidor")
    void rangoInvalido() throws Exception {
        pedir("periodo=personalizado&desde=2026-11-10&hasta=2026-11-01").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores[0].campo").value("hasta"));
        pedir("periodo=personalizado&desde=2026-02-31&hasta=2026-11-01").andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("CSV: se descarga con nombre propio, los acentos bien y los mismos números")
    void exportar() throws Exception {
        turno(anaId, luciaId, "2026-11-10T10:00", "completado", 8000);

        byte[] archivo = csv("periodo=mes").andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION,
                        containsString("resumen-demo-2026-11-01-a-2026-11-30.csv")))
                .andReturn().getResponse().getContentAsByteArray();

        assertThat(new String(archivo, StandardCharsets.UTF_8)).startsWith("\uFEFFLocal;demo\r\n")
                .contains("Ingresos completados;8000\r\n", "Ana;1;1;0;8000;;\r\n", "2026-11-10;1;8000;0\r\n", "Comisión");
    }

    private ResultActions pedir(String parametros) throws Exception {
        return mockMvc.perform(get("/api/admin/dashboard?" + parametros).header(HttpHeaders.HOST, "demo.localhost").cookie(admin));
    }

    private ResultActions csv(String parametros) throws Exception {
        return mockMvc.perform(get("/api/admin/dashboard/csv?" + parametros).header(HttpHeaders.HOST, "demo.localhost").cookie(admin));
    }

    private ResultActions guardarComision(UUID profesional, String porcentaje) throws Exception {
        return mockMvc.perform(put("/api/admin/profesionales/" + profesional + "/comision")
                .header(HttpHeaders.HOST, "demo.localhost").cookie(admin).with(PanelDeTest.conCsrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"porcentaje\": " + porcentaje + "}"));
    }

    private void asistencia(UUID turno) throws Exception {
        mockMvc.perform(post("/api/panel/turnos/" + turno + "/asistencia").header(HttpHeaders.HOST, "demo.localhost")
                .cookie(admin).with(PanelDeTest.conCsrf()).contentType(MediaType.APPLICATION_JSON).content("{\"vino\": true}"))
                .andExpect(status().isOk());
    }

    private UUID local(String subdominio, String plan) {
        UUID id = jdbc.queryForObject("INSERT INTO local (nombre, subdominio, plan) VALUES (?, ?, ?) RETURNING id",
                UUID.class, subdominio, subdominio, plan);
        jdbc.update("INSERT INTO usuario (local_id, email, password_hash, rol) VALUES (?, ?, ?, 'admin')",
                id, "duenio@" + subdominio + ".com", encoder.encode(CLAVE));
        return id;
    }

    private UUID servicio(UUID local, String nombre) {
        return jdbc.queryForObject("INSERT INTO servicio (local_id, nombre, duracion_min, precio) VALUES (?, ?, 30, 8000) RETURNING id",
                UUID.class, local, nombre);
    }

    private UUID profesional(UUID local, String nombre) {
        return jdbc.queryForObject("INSERT INTO profesional (local_id, nombre) VALUES (?, ?) RETURNING id", UUID.class, local, nombre);
    }

    private UUID cliente(UUID local, String nombre, String telefono) {
        return jdbc.queryForObject("INSERT INTO cliente (local_id, nombre, telefono) VALUES (?, ?, ?) RETURNING id",
                UUID.class, local, nombre, telefono);
    }

    private UUID turno(UUID profesional, UUID cliente, String inicio, String estado, int precio) {
        UUID id = jdbc.queryForObject("""
                INSERT INTO turno (local_id, profesional_id, cliente_id, tipo, estado, inicio, fin, ocupado_hasta)
                VALUES (?, ?, ?, 'manual', ?, ?::timestamptz, ?::timestamptz + interval '30 minutes', ?::timestamptz + interval '30 minutes')
                RETURNING id
                """, UUID.class, demoId, profesional, cliente, estado, inicio + "-03:00", inicio + "-03:00", inicio + "-03:00");
        agregarServicio(id, corteId, precio);
        return id;
    }

    private void agregarServicio(UUID turno, UUID servicio, int precio) {
        jdbc.update("INSERT INTO turno_servicio (local_id, turno_id, servicio_id, duracion_min, precio) VALUES (?, ?, ?, 30, ?)",
                demoId, turno, servicio, precio);
    }

    private void bloqueo(String inicio) {
        jdbc.update("""
                INSERT INTO turno (local_id, profesional_id, tipo, estado, inicio, fin, ocupado_hasta)
                VALUES (?, ?, 'bloqueo', 'confirmado', ?::timestamptz, ?::timestamptz + interval '3 hours', ?::timestamptz + interval '3 hours')
                """, demoId, anaId, inicio + "-03:00", inicio + "-03:00", inicio + "-03:00");
    }
}
