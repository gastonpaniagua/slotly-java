package ar.com.slotly.seguridad;

import java.time.Duration;
import java.util.Optional;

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

// Un usuario del panel cambia su propia contraseña (HU-52). Pide la actual, así quien encuentra una compu con la
// sesión abierta no se queda con la cuenta, y cierra las demás sesiones: si alguien había entrado, queda afuera.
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
        if (!habilitado()) {
            throw new SlotlyException(HttpStatus.CONFLICT, "NO_DISPONIBLE_EN_LA_DEMO",
                    "En la demo no se puede cambiar la contraseña.");
        }
        // La misma cuenta de 5 fallos que el login, pero aparte: equivocarse acá no bloquea el ingreso.
        String clave = "cuenta|" + usuario.id();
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
        if (nueva.equals(actual)) {
            throw new ValidacionException("nueva", "Elegí una contraseña distinta de la actual.");
        }

        jdbc.update("UPDATE usuario SET password_hash = ? WHERE id = ? AND local_id = ?", encoder.encode(nueva),
                usuario.id(), usuario.localId());
        jdbc.update("DELETE FROM spring_session WHERE principal_name = ? AND session_id <> ?", usuario.getName(),
                sesionActual);
    }
}
