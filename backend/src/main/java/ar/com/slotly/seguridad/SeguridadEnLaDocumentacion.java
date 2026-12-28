package ar.com.slotly.seguridad;

import java.util.Map;

import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.PathItem;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;

// Swagger muestra qué pide cada endpoint del panel (Etapa 9): la sesión (la cookie del login, D1) y, en los que
// cambian algo, el token CSRF. Solo documenta: quien protege es SecurityConfig. Lo público no pide nada; "Mi turno"
// y "Mis turnos" piden su token en un header que ya figura como parámetro de cada endpoint.
@Configuration
class SeguridadEnLaDocumentacion {

    static final String SESION = "sesion";
    static final String CSRF = "csrf";

    @Bean
    OpenApiCustomizer seguridadDelPanel() {
        return api -> {
            api.getComponents()
                    .addSecuritySchemes(SESION, new SecurityScheme().type(SecurityScheme.Type.APIKEY)
                            .in(SecurityScheme.In.COOKIE).name("SLOTLY_SESION")
                            .description("La sesión del panel: la deja el navegador al ingresar en /ingresar."))
                    .addSecuritySchemes(CSRF, new SecurityScheme().type(SecurityScheme.Type.APIKEY)
                            .in(SecurityScheme.In.HEADER).name("X-XSRF-TOKEN")
                            .description("El valor de la cookie XSRF-TOKEN, repetido en este header (POST, PUT, PATCH, DELETE)."));
            api.getPaths().forEach((ruta, operaciones) -> {
                if (pideSesion(ruta)) {
                    marcar(operaciones);
                }
            });
        };
    }

    // El panel y la administración, menos entrar, salir y recuperar la contraseña, que funcionan sin sesión.
    private static boolean pideSesion(String ruta) {
        return (ruta.startsWith("/api/panel/") || ruta.startsWith("/api/admin/"))
                && !ruta.equals("/api/panel/ingresar") && !ruta.equals("/api/panel/salir")
                && !ruta.startsWith("/api/panel/recuperacion");
    }

    private static void marcar(PathItem operaciones) {
        for (Map.Entry<PathItem.HttpMethod, Operation> entrada
                : operaciones.readOperationsMap().entrySet()) {
            SecurityRequirement requisito = new SecurityRequirement().addList(SESION);
            if (!entrada.getKey().name().equals(HttpMethod.GET.name())) {
                requisito.addList(CSRF);
            }
            entrada.getValue().addSecurityItem(requisito);
        }
    }
}
