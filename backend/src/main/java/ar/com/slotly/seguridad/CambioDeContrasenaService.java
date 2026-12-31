package ar.com.slotly.seguridad;

import java.time.Duration;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ar.com.slotly.SlotlyProperties;
import ar.com.slotly.error.DemasiadosIntentosException;
import ar.com.slotly.error.SlotlyException;
import ar.com.slotly.error.ValidacionException;
import ar.com.slotly.usuario.UsuarioSesion;

// Las formas de cambiar una contraseña del panel. La propia (HU-52) pide la actual, así quien encuentra una compu
// con la sesión abierta no se queda con la cuenta, y cierra las demás sesiones: si alguien había entrado, queda afuera.
// La de un profesional que se la olvidó la pone el admin (HU-53). Y
// quien se olvidó la suya la cambia con el link que le llega por mail (HU-54, RecuperacionService).
// También el mail con el que se entra (HU-55), con las mismas reglas: es la mitad del ingreso, y ahí llega ese link.
@Service
public class CambioDeContrasenaService {

    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final IntentosDeIngreso intentos;
    private final SlotlyProperties propiedades;

    CambioDeContrasenaService(JdbcTemplate jdbc, PasswordEncoder encoder, IntentosDeIngreso intentos,
            SlotlyProperties propiedades) {
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.intentos = intentos;
        this.propiedades = propiedades;
    }

    // En la demo publicada la contraseña es pública: si se pudiera cambiar, cualquiera dejaría afuera a los demás.
    public boolean habilitado() {
        return !propiedades.demo();
    }

    @Transactional
    public void cambiar(UsuarioSesion usuario, String actual, String nueva, String sesionActual) {
        exigirHabilitado("la contraseña");
        comprobarActual(usuario, actual);
        if (nueva.equals(actual)) {
            throw new ValidacionException("nueva", "Elegí una contraseña distinta de la actual.");
        }

        jdbc.update("UPDATE usuario SET password_hash = ? WHERE id = ? AND local_id = ?", encoder.encode(nueva),
                usuario.id(), usuario.localId());
        jdbc.update("DELETE FROM spring_session WHERE principal_name = ? AND session_id <> ?", usuario.getName(),
                sesionActual);
        anularLinks(usuario.id());
    }

    // El propio mail (HU-55). Pide la contraseña: con el mail cambiado, el link para recuperarla le llegaría a otro.
    // Las sesiones siguen abiertas: la contraseña es la misma, y si se escribió mal todavía se puede corregir.
    @Transactional
    public void cambiarMail(UsuarioSesion usuario, String actual, String email) {
        exigirHabilitado("el mail");
        comprobarActual(usuario, actual);
        ponerMail(usuario.localId(), usuario.id(), email);
    }

    // El mail de la base y no el de la sesión, que recuerda el que tenía al entrar.
    public String mailDe(UsuarioSesion usuario) {
        return jdbc.queryForObject("SELECT email FROM usuario WHERE id = ? AND local_id = ?", String.class,
                usuario.id(), usuario.localId());
    }

    private void comprobarActual(UsuarioSesion usuario, String actual) {
        // La misma cuenta de 5 fallos que el login, pero aparte: equivocarse acá no bloquea el ingreso.
        String clave = claveDeLaCuenta(usuario.id());
        Optional<Duration> bloqueo = intentos.bloqueo(clave);
        if (bloqueo.isPresent()) {
            throw new DemasiadosIntentosException("Demasiados intentos. Probá de nuevo en 15 minutos.",
                    bloqueo.get().toSeconds());
        }

        String hash = jdbc.queryForObject("SELECT password_hash FROM usuario WHERE id = ? AND local_id = ?",
                String.class, usuario.id(), usuario.localId());
        if (!encoder.matches(actual, hash)) {
            intentos.registrarFallo(clave);
            // 400 en el campo y no 401: la sesión sigue siendo válida (el front toma un 401 como "volvé a entrar").
            throw new ValidacionException("actual", "La contraseña actual no es correcta.");
        }
        intentos.registrarExito(clave);
    }

    // El admin le pone una contraseña nueva a un profesional de su local (HU-53). No sirve para un usuario admin: sería
    // la forma de cambiar la propia, o la de otro admin, sin saber la actual.
    @Transactional
    public void restablecer(UUID localId, UUID profesionalId, String nueva) {
        exigirHabilitado("la contraseña");
        UsuarioDelProfesional usuario = usuarioDelProfesional(localId, profesionalId, "su contraseña se cambia");
        ponerOtra(localId, usuario.id(), usuario.email(), nueva);
    }

    // El admin corrige el mail de un profesional de su local (HU-55), por ejemplo si perdió esa cuenta.
    @Transactional
    public void cambiarMailDe(UUID localId, UUID profesionalId, String email) {
        exigirHabilitado("el mail");
        UsuarioDelProfesional usuario = usuarioDelProfesional(localId, profesionalId, "su mail se cambia");
        ponerMail(localId, usuario.id(), email);
    }

    private UsuarioDelProfesional usuarioDelProfesional(UUID localId, UUID profesionalId, String queSeCambia) {
        List<UsuarioDelProfesional> encontrados = jdbc.query("""
                SELECT id, email, rol FROM usuario WHERE local_id = ? AND profesional_id = ? AND activo
                """, (fila, n) -> new UsuarioDelProfesional(fila.getObject("id", UUID.class), fila.getString("email"),
                fila.getString("rol")), localId, profesionalId);
        if (encontrados.isEmpty()) {
            throw new SlotlyException(HttpStatus.CONFLICT, "SIN_USUARIO",
                    "Este profesional no tiene un usuario activo del panel.");
        }
        UsuarioDelProfesional usuario = encontrados.get(0);
        if (UsuarioSesion.ADMIN.equals(usuario.rol())) {
            throw new SlotlyException(HttpStatus.CONFLICT, "USUARIO_ADMIN",
                    "Es un usuario admin: " + queSeCambia + " desde Mi cuenta.");
        }
        return usuario;
    }

    private void ponerMail(UUID localId, UUID usuarioId, String email) {
        String nuevo = email.trim().toLowerCase();
        try {
            int cambiados = jdbc.update("UPDATE usuario SET email = ? WHERE id = ? AND local_id = ? AND email <> ?",
                    nuevo, usuarioId, localId, nuevo);
            if (cambiados == 0) {
                throw new ValidacionException("email", "Ese ya es el mail de la cuenta.");
            }
        } catch (DuplicateKeyException e) {
            throw new ValidacionException("email", "Ese mail ya tiene un usuario en este local.");
        }
        // Un link pedido con el mail anterior quedó en esa casilla: no tiene que servir más.
        anularLinks(usuarioId);
    }

    // La puso su dueño con el link del mail (HU-54). Quien llama ya comprobó el link; acá, solo el cambio.
    @Transactional
    public void recuperar(UUID localId, UUID usuarioId, String nueva) {
        exigirHabilitado("la contraseña");
        String email = jdbc.queryForObject("SELECT email FROM usuario WHERE id = ? AND local_id = ?", String.class,
                usuarioId, localId);
        ponerOtra(localId, usuarioId, email, nueva);
    }

    // Para quien se la olvidó: cambia la contraseña y cierra todas sus sesiones.
    private void ponerOtra(UUID localId, UUID usuarioId, String email, String nueva) {
        jdbc.update("UPDATE usuario SET password_hash = ? WHERE id = ? AND local_id = ?", encoder.encode(nueva),
                usuarioId, localId);
        jdbc.update("DELETE FROM spring_session WHERE principal_name = ?", usuarioId.toString());
        anularLinks(usuarioId);
        // Quien se la olvidó suele haber quedado bloqueado probando: con la nueva entra sin esperar 15 minutos.
        intentos.registrarExito(IngresoService.claveDeIntentos(localId, email));
        intentos.registrarExito(claveDeLaCuenta(usuarioId));
    }

    // Con la contraseña o el mail recién cambiados, un link viejo (HU-54) no tiene que poder cambiar la contraseña.
    private void anularLinks(UUID usuarioId) {
        jdbc.update("""
                UPDATE recuperacion_contrasena SET estado = 'anulada'
                WHERE usuario_id = ? AND estado IN ('pendiente', 'enviada')
                """, usuarioId);
    }

    private record UsuarioDelProfesional(UUID id, String email, String rol) {
    }

    private void exigirHabilitado(String que) {
        if (!habilitado()) {
            throw new SlotlyException(HttpStatus.CONFLICT, "NO_DISPONIBLE_EN_LA_DEMO",
                    "En la demo no se puede cambiar " + que + ".");
        }
    }

    private static String claveDeLaCuenta(UUID usuario) {
        return "cuenta|" + usuario;
    }
}
