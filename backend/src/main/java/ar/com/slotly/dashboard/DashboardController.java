package ar.com.slotly.dashboard;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;

import ar.com.slotly.error.SlotlyException;
import ar.com.slotly.local.Local;
import ar.com.slotly.local.LocalResolver;

// Dashboard Pro: solo el admin (/api/admin/**) de un local con plan Pro. El plan se controla acá en cada pedido; que el
// panel no muestre el botón no alcanza, porque a la API se la puede llamar a mano.
@RestController
class DashboardController {

    private final LocalResolver localResolver;
    private final DashboardService dashboard;

    DashboardController(LocalResolver localResolver, DashboardService dashboard) {
        this.localResolver = localResolver;
        this.dashboard = dashboard;
    }

    // porcentaje: de 0 a 100, con hasta dos decimales; null la deja sin definir.
    record ComisionRequest(
            @Schema(types = {"number", "null"})
            @DecimalMin(value = "0", message = "La comisión va de 0 a 100 %.")
            @DecimalMax(value = "100", message = "La comisión va de 0 a 100 %.")
            @Digits(integer = 3, fraction = 2, message = "La comisión puede tener hasta dos decimales.") BigDecimal porcentaje) {
    }

    @GetMapping("/api/admin/dashboard")
    @Operation(summary = "Ingresos, turnos, profesionales, servicios y demanda de un período (plan Pro)")
    Dashboard verDashboard(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @Parameter(description = "hoy, semana, mes, mes-pasado o personalizado (con desde y hasta)")
            @RequestParam(defaultValue = "mes") String periodo,
            @RequestParam(required = false) LocalDate desde, @RequestParam(required = false) LocalDate hasta) {
        return dashboard.calcular(localPro(host), periodo, desde, hasta);
    }

    @GetMapping("/api/admin/dashboard/csv")
    @Operation(summary = "El mismo período, como CSV para Excel (plan Pro)")
    ResponseEntity<byte[]> descargarDashboard(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @RequestParam(defaultValue = "mes") String periodo,
            @RequestParam(required = false) LocalDate desde, @RequestParam(required = false) LocalDate hasta) {
        Local local = localPro(host);
        Dashboard datos = dashboard.calcular(local, periodo, desde, hasta);
        String archivo = "resumen-" + local.getSubdominio() + "-" + datos.desde() + "-a-" + datos.hasta() + ".csv";
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv;charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(archivo).build().toString())
                .body(DashboardCsv.de(local.getNombre(), datos));
    }

    @PutMapping("/api/admin/profesionales/{id}/comision")
    @Operation(summary = "Define la comisión de un profesional; no cambia los turnos ya completados con otra (plan Pro)")
    ResponseEntity<Void> guardarComision(@Parameter(hidden = true) @RequestHeader(HttpHeaders.HOST) String host,
            @PathVariable UUID id, @Valid @RequestBody ComisionRequest pedido) {
        dashboard.guardarComision(localPro(host), id, pedido.porcentaje());
        return ResponseEntity.noContent().build();
    }

    private Local localPro(String host) {
        Local local = localResolver.resolver(host);
        if (!local.esPro()) {
            throw new SlotlyException(HttpStatus.FORBIDDEN, "PLAN_INSUFICIENTE", "Esta función es del plan Pro.");
        }
        return local;
    }
}
