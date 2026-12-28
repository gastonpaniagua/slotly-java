package ar.com.slotly.recuperacion;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ar.com.slotly.error.SlotlyException;
import ar.com.slotly.local.Local;
import ar.com.slotly.mail.EnvioDeMails;
import ar.com.slotly.reserva.TokenSecreto;
import ar.com.slotly.seguridad.CambioDeContrasenaService;

// "Olvidé mi contraseña" (HU-54), para el admin y los profesionales: se pide con el mail y se termina con el link que
// llega ahí. El mail lo manda TrabajoDeRecuperacion.
@Service
public class RecuperacionService {

    static final int MAXIMO_POR_HORA = 3;

    private final JdbcTemplate jdbc;
    private final Clock reloj;
    private final CambioDeContrasenaService contrasenas;
    private final EnvioDeMails mails;

    RecuperacionService(JdbcTemplate jdbc, Clock reloj, CambioDeContrasenaService contrasenas, EnvioDeMails mails) {
        this.jdbc = jdbc;
        this.reloj = reloj;
        this.contrasenas = contrasenas;
        this.mails = mails;
    }

    // No en la demo publicada (la contraseña es de todos) ni en un servidor que no puede mandar mails.
    public boolean disponible() {
        return contrasenas.habilitado() && mails.disponible();
    }

    // Anota el pedido y nada más. Quien llama recibe siempre lo mismo, exista o no la cuenta y aunque haya pasado el
    // tope por hora: así nadie averigua qué mails tienen usuario. El mail sale después, por el trabajo programado, para
    // que la respuesta tampoco tarde distinto.
    @Transactional
    public void pedir(Local local, String email) {
        exigirDisponible();
        Instant ahora = reloj.instant();
        // La fila del usuario queda bloqueada: dos pedidos a la vez no pasan los dos el tope.
        List<UUID> usuarios = jdbc.queryForList(
                "SELECT id FROM usuario WHERE local_id = ? AND email = ? AND activo FOR UPDATE", UUID.class,
                local.getId(), email.trim().toLowerCase());
        if (usuarios.isEmpty()) {
            return;
        }
        UUID usuario = usuarios.get(0);
        Integer deLaUltimaHora = jdbc.queryForObject(
                "SELECT count(*) FROM recuperacion_contrasena WHERE usuario_id = ? AND creada_en > ?", Integer.class,
                usuario, Timestamp.from(ahora.minus(Duration.ofHours(1))));
        if (deLaUltimaHora != null && deLaUltimaHora >= MAXIMO_POR_HORA) {
            return;
        }
        jdbc.update("INSERT INTO recuperacion_contrasena (usuario_id, enviar_en, creada_en) VALUES (?, ?, ?)", usuario,
                Timestamp.from(ahora), Timestamp.from(ahora));
    }

    // Con el link del mail, pone la contraseña nueva. Vencido, usado, anulado, de otro local o inventado: mismo error.
    @Transactional
    public void cambiar(Local local, String token, String nueva) {
        exigirDisponible();
        Instant ahora = reloj.instant();
        // FOR UPDATE: si el mismo link llega dos veces a la vez, el segundo espera y ya lo encuentra usado.
        List<Pedido> pedidos = jdbc.query("""
                SELECT r.id, r.usuario_id FROM recuperacion_contrasena r JOIN usuario u ON u.id = r.usuario_id
                WHERE r.token_hash = ? AND r.estado = 'enviada' AND r.vence_en > ? AND u.local_id = ? AND u.activo
                FOR UPDATE OF r
                """, (fila, n) -> new Pedido(fila.getObject("id", UUID.class), fila.getObject("usuario_id", UUID.class)),
                TokenSecreto.hash(token), Timestamp.from(ahora), local.getId());
        if (pedidos.isEmpty()) {
            throw new SlotlyException(HttpStatus.BAD_REQUEST, "LINK_INVALIDO",
                    "Este link venció o ya se usó. Pedí uno nuevo.");
        }
        Pedido pedido = pedidos.get(0);
        jdbc.update("UPDATE recuperacion_contrasena SET estado = 'usada', usada_en = ? WHERE id = ?",
                Timestamp.from(ahora), pedido.id());
        contrasenas.recuperar(local.getId(), pedido.usuario(), nueva);
    }

    private record Pedido(UUID id, UUID usuario) {
    }

    private void exigirDisponible() {
        if (!disponible()) {
            throw new SlotlyException(HttpStatus.CONFLICT, "RECUPERACION_NO_DISPONIBLE",
                    "Acá no se puede recuperar la contraseña por mail.");
        }
    }
}
