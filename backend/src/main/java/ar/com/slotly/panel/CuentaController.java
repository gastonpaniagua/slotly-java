package ar.com.slotly.panel;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import ar.com.slotly.seguridad.CambioDeContrasenaService;
import ar.com.slotly.usuario.UsuarioSesion;

// "Mi cuenta" (HU-52), para el admin y los profesionales. Siempre sobre el usuario de la sesión: el pedido no dice
// de quién es la contraseña, así nadie puede cambiar la de otro.
@RestController
class CuentaController {

    private final CambioDeContrasenaService contrasenas;

    CuentaController(CambioDeContrasenaService contrasenas) {
        this.contrasenas = contrasenas;
    }

    // puedeCambiarContrasena es false en la demo publicada: la pantalla lo avisa en vez de mostrar el formulario.
    record Cuenta(String email, boolean puedeCambiarContrasena) {
    }

    record CambiarContrasenaRequest(
            @NotBlank(message = "Ingresá tu contraseña actual.") @Size(max = 200) String actual,
            @NotBlank(message = "Ingresá una contraseña.")
            @Size(min = 8, max = 200, message = "La contraseña tiene que tener entre 8 y 200 caracteres.") String nueva) {
    }

    @GetMapping("/api/panel/cuenta")
    @Operation(summary = "La cuenta del usuario de la sesión (HU-52)")
    Cuenta ver(@AuthenticationPrincipal UsuarioSesion usuario) {
        return new Cuenta(usuario.email(), contrasenas.habilitado());
    }

    @PostMapping("/api/panel/cuenta/contrasena")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Cambia la contraseña del usuario de la sesión y cierra sus otras sesiones (HU-52)")
    void cambiarContrasena(@AuthenticationPrincipal UsuarioSesion usuario,
            @Valid @RequestBody CambiarContrasenaRequest pedido, HttpServletRequest request) {
        contrasenas.cambiar(usuario, pedido.actual(), pedido.nueva(), request.getSession().getId());
        // Esta sesión sigue abierta, con otro id: si alguien tenía copiada la cookie, tampoco le sirve más.
        request.changeSessionId();
    }
}
