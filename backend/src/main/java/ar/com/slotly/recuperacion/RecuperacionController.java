package ar.com.slotly.recuperacion;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import ar.com.slotly.local.LocalResolver;

// "Olvidé mi contraseña" del panel (HU-54). Sin sesión, como el ingreso; los POST pasan por el límite por IP.
@RestController
class RecuperacionController {

    private final LocalResolver localResolver;
    private final RecuperacionService recuperacion;

    RecuperacionController(LocalResolver localResolver, RecuperacionService recuperacion) {
        this.localResolver = localResolver;
        this.recuperacion = recuperacion;
    }

    record Recuperacion(boolean disponible) {
    }

    record PedirRecuperacionRequest(
            @NotBlank(message = "Ingresá tu mail.") @Size(max = 120, message = "El mail es demasiado largo.")
            @Pattern(regexp = "\\s*[^@\\s]+@[^@\\s]+\\.[^@\\s]+\\s*", message = "Revisá el mail.") String email) {
    }

    record ContrasenaRecuperadaRequest(
            @NotBlank @Size(max = 200) String token,
            @NotBlank(message = "Ingresá una contraseña.")
            @Size(min = 8, max = 200, message = "La contraseña tiene que tener entre 8 y 200 caracteres.") String nueva) {
    }

    @GetMapping("/api/panel/recuperacion")
    @Operation(summary = "Si acá se puede recuperar la contraseña por mail (HU-54)")
    Recuperacion ver() {
        return new Recuperacion(recuperacion.disponible());
    }

    @PostMapping("/api/panel/recuperacion")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Operation(summary = "Pide el link para poner una contraseña nueva; responde igual exista o no la cuenta (HU-54)")
    void pedir(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @Valid @RequestBody PedirRecuperacionRequest pedido) {
        recuperacion.pedir(localResolver.resolver(host), pedido.email());
    }

    @PostMapping("/api/panel/recuperacion/contrasena")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Con el link del mail, pone la contraseña nueva y cierra todas las sesiones (HU-54)")
    void cambiar(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @Valid @RequestBody ContrasenaRecuperadaRequest pedido) {
        recuperacion.cambiar(localResolver.resolver(host), pedido.token(), pedido.nueva());
    }
}
