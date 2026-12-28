package ar.com.slotly.recuperacion;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import ar.com.slotly.SlotlyProperties;
import ar.com.slotly.mail.EnvioDeMails;
import ar.com.slotly.reserva.TokenSecreto;

// Manda los mails de "Olvidé mi contraseña" (HU-54). La cola es la tabla, igual que en TrabajoDeMensajes. El link se
// inventa acá, justo antes de mandarlo: en la base queda solo el hash, y los 30 minutos corren desde que sale.
@Component
public class TrabajoDeRecuperacion {

    private static final Logger LOG = LoggerFactory.getLogger(TrabajoDeRecuperacion.class);

    static final Duration VIGENCIA = Duration.ofMinutes(30);
    // Después del primer intento, hasta 3 reintentos; esperas entre uno y otro.
    static final List<Duration> ESPERAS = List.of(Duration.ofMinutes(1), Duration.ofMinutes(5), Duration.ofMinutes(15));
    // Las filas viejas no sirven para nada (el tope mira la última hora).
    private static final Duration SE_BORRAN = Duration.ofDays(1);
    private static final int MAXIMO_POR_VUELTA = 20;

    private final JdbcTemplate jdbc;
    private final TransactionTemplate transaccion;
    private final EnvioDeMails mails;
    private final Clock reloj;
    private final String urlSitio;

    TrabajoDeRecuperacion(JdbcTemplate jdbc, PlatformTransactionManager transacciones, EnvioDeMails mails, Clock reloj,
            SlotlyProperties propiedades) {
        this.jdbc = jdbc;
        this.transaccion = new TransactionTemplate(transacciones);
        this.mails = mails;
        this.reloj = reloj;
        this.urlSitio = propiedades.urlSitio();
    }

    private record Pendiente(UUID id, int intentos, String email, boolean activo, String local, String subdominio) {
    }

    // Una vuelta: manda lo que ya tocaba y borra lo viejo. Devuelve cuántos procesó.
    public int enviarPendientes() {
        int procesados = 0;
        while (procesados < MAXIMO_POR_VUELTA && Boolean.TRUE.equals(transaccion.execute(estado -> procesarUno()))) {
            procesados++;
        }
        jdbc.update("DELETE FROM recuperacion_contrasena WHERE creada_en < ?",
                Timestamp.from(reloj.instant().minus(SE_BORRAN)));
        return procesados;
    }

    private boolean procesarUno() {
        Instant ahora = reloj.instant();
        List<Pendiente> pendientes = jdbc.query("""
                SELECT r.id, r.intentos, u.email, u.activo, l.nombre, l.subdominio
                FROM recuperacion_contrasena r
                JOIN usuario u ON u.id = r.usuario_id
                JOIN local l ON l.id = u.local_id
                WHERE r.estado = 'pendiente' AND r.enviar_en <= ?
                ORDER BY r.enviar_en, r.id
                LIMIT 1
                FOR UPDATE OF r SKIP LOCKED
                """, (fila, n) -> new Pendiente(fila.getObject("id", UUID.class), fila.getInt("intentos"),
                fila.getString("email"), fila.getBoolean("activo"), fila.getString("nombre"),
                fila.getString("subdominio")), Timestamp.from(ahora));
        if (pendientes.isEmpty()) {
            return false;
        }
        Pendiente pedido = pendientes.get(0);
        if (!pedido.activo()) {
            jdbc.update("UPDATE recuperacion_contrasena SET estado = 'anulada' WHERE id = ?", pedido.id());
            return true;
        }
        String token = TokenSecreto.nuevo();
        try {
            mails.enviar(redactar(pedido, token));
        } catch (RuntimeException error) {
            fallo(pedido, error, ahora);
            return true;
        }
        jdbc.update("""
                UPDATE recuperacion_contrasena SET estado = 'enviada', token_hash = ?, vence_en = ?, enviada_en = ?
                WHERE id = ?
                """, TokenSecreto.hash(token), Timestamp.from(ahora.plus(VIGENCIA)), Timestamp.from(ahora), pedido.id());
        return true;
    }

    // El link sale de la configuración y no del pedido: nadie puede hacer que apunte a otro sitio. El token va después
    // del #, que el navegador no le manda al servidor: así no queda en los logs.
    private EnvioDeMails.Mail redactar(Pendiente pedido, String token) {
        String link = urlSitio.replace("{subdominio}", pedido.subdominio()) + "/restablecer#t=" + token;
        return new EnvioDeMails.Mail(pedido.local(), pedido.email(), "Recuperar tu contraseña de " + pedido.local(), """
                Hola. Pediste poner una contraseña nueva para el panel de %s.

                Entrá a este link para elegirla. Vence en %d minutos y sirve una sola vez:
                %s

                Si no lo pediste, ignorá este mail: tu contraseña sigue siendo la misma.
                """.formatted(pedido.local(), VIGENCIA.toMinutes(), link));
    }

    // Al log va solo el tipo de error: el mensaje del servidor de mail suele traer la dirección.
    private void fallo(Pendiente pedido, RuntimeException error, Instant ahora) {
        int intentos = pedido.intentos() + 1;
        LOG.warn("No se pudo mandar el mail de recuperación {} (intento {}): {}", pedido.id(), intentos,
                error.getClass().getSimpleName());
        if (intentos > ESPERAS.size()) {
            jdbc.update("UPDATE recuperacion_contrasena SET estado = 'fallida', intentos = ? WHERE id = ?", intentos,
                    pedido.id());
        } else {
            jdbc.update("UPDATE recuperacion_contrasena SET intentos = ?, enviar_en = ? WHERE id = ?", intentos,
                    Timestamp.from(ahora.plus(ESPERAS.get(intentos - 1))), pedido.id());
        }
    }
}
