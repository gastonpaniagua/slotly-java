package ar.com.slotly.lookbook;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;

import ar.com.slotly.error.SlotlyException;
import ar.com.slotly.local.LocalResolver;

// La revista del local del Host (Etapa 10). Pública como el resto de /api/publico.
@RestController
class LookbookPublicoController {

    private final LocalResolver localResolver;
    private final LookbookPublico lookbookPublico;

    LookbookPublicoController(LocalResolver localResolver, LookbookPublico lookbookPublico) {
        this.localResolver = localResolver;
        this.lookbookPublico = lookbookPublico;
    }

    @GetMapping("/api/publico/lookbook")
    @Operation(summary = "La revista del local con sus trabajos publicados (HU-40, HU-41); 404 si está apagada o vacía")
    LookbookPublico.Revista revista(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host) {
        return lookbookPublico.revista(localResolver.resolver(host).getId())
                .orElseThrow(() -> new SlotlyException(HttpStatus.NOT_FOUND, "LOOKBOOK_NO_DISPONIBLE",
                        "Este local no tiene una revista para mostrar."));
    }
}
