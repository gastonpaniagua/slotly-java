package ar.com.slotly;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

// La documentación OpenAPI se genera, es pública y describe la home (de ella salen los tipos del front).
@IntegrationTest
class DocumentacionApiTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    @DisplayName("Etapa 1: /v3/api-docs responde sin login y documenta GET /api/publico/local")
    void documentaLaApiPublica() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paths['/api/publico/local'].get").exists())
                .andExpect(jsonPath("$.components.schemas.LocalPublicoResponse").exists())
                .andExpect(jsonPath("$.paths['/api/publico/local'].get.parameters").doesNotExist())
                // Un campo opcional se documenta como "puede ser null"; uno obligatorio, no.
                .andExpect(jsonPath("$.components.schemas.LocalPublicoResponse.properties.logoUrl.type",
                        containsInAnyOrder("string", "null")))
                .andExpect(jsonPath("$.components.schemas.LocalPublicoResponse.properties.nombre.type").value("string"));
    }

    @Test
    @DisplayName("Etapa 9: Swagger dice qué pide el panel (la sesión, y el CSRF si cambia algo); lo público, nada")
    void documentaLaSeguridad() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.components.securitySchemes.sesion.in").value("cookie"))
                .andExpect(jsonPath("$.components.securitySchemes.sesion.name").value("SLOTLY_SESION"))
                .andExpect(jsonPath("$.components.securitySchemes.csrf.name").value("X-XSRF-TOKEN"))
                .andExpect(jsonPath("$.paths['/api/panel/yo'].get.security[0].sesion").exists())
                .andExpect(jsonPath("$.paths['/api/panel/yo'].get.security[0].csrf").doesNotExist())
                .andExpect(jsonPath("$.paths['/api/admin/servicios'].post.security[0].sesion").exists())
                .andExpect(jsonPath("$.paths['/api/admin/servicios'].post.security[0].csrf").exists())
                .andExpect(jsonPath("$.paths['/api/panel/ingresar'].post.security").doesNotExist())
                .andExpect(jsonPath("$.paths['/api/publico/local'].get.security").doesNotExist());
    }
}
