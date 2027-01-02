package ar.com.slotly.dashboard;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonFormat;

import io.swagger.v3.oas.annotations.media.Schema;

// Todo lo que muestra el Dashboard Pro para un período. Los porcentajes y promedios son null cuando no hay con qué
// calcularlos (0 turnos marcados no es 0 % de ausentismo).
// comparacion es null si el período todavía no empezó. Agrupado por "semana", el dia de cada punto es el primero.
record Dashboard(LocalDate hoy, LocalDate desde, LocalDate hasta, Totales totales, Comparacion comparacion,
        ClientesDelPeriodo clientes, @Schema(allowableValues = {"dia", "semana"}) String agrupacion,
        List<PuntoDelGrafico> grafico, List<ServicioDelRanking> servicios, List<RendimientoProfesional> profesionales,
        List<HoraDemandada> demanda, SinMarcar sinMarcar) {

    // turnos: confirmados + completados + ausentes. ingresosEstimados: completados + confirmados.
    // sinMarcar: ya terminaron y nadie marcó si el cliente vino, así que no suman a lo completado.
    // cancelados: sin los reprogramados, que tienen un turno nuevo en su lugar.
    @Schema(name = "TotalesDelDashboard")
    record Totales(long ingresosCompletados, long ingresosEstimados, long perdidoPorAusencias, int turnos,
            int completados, int ausentes, int sinMarcar, int cancelados,
            @Schema(types = {"number", "null"}) Double ausentismo, @Schema(types = {"number", "null"}) Double cancelacion,
            @Schema(types = {"integer", "null"}, format = "int64") Long ticketPromedio) {

        static Totales de(long ingresosCompletados, long porCobrar, long perdido, int turnos, int completados, int ausentes,
                int sinMarcar, int cancelados) {
            return new Totales(ingresosCompletados, ingresosCompletados + porCobrar, perdido, turnos, completados, ausentes,
                    sinMarcar, cancelados, porcentaje(ausentes, completados + ausentes),
                    porcentaje(cancelados, turnos + cancelados),
                    completados == 0 ? null : Math.round((double) ingresosCompletados / completados));
        }

        // Con un decimal: 2 de 30 → 6.7.
        private static Double porcentaje(int parte, int total) {
            return total == 0 ? null : Math.round(parte * 1000.0 / total) / 10.0;
        }
    }

    // Los mismos días de los dos períodos, para que la comparación sea justa (ver Periodo). hastaAhora: el período está en
    // curso, así que los dos se cortan a la hora actual (hoy a las 11 se compara con ayer hasta las 11).
    @Schema(name = "ComparacionDelDashboard")
    record Comparacion(LocalDate desde, LocalDate hasta, boolean hastaAhora, Totales actual, Totales anterior) {
    }

    // Solo clientes con teléfono: sin él, cada turno manual crea un cliente y todos parecerían nuevos.
    record ClientesDelPeriodo(int nuevos, int recurrentes) {
    }

    // ingresosPendientes: los de los turnos confirmados. Sumados a los completados dan los estimados.
    record PuntoDelGrafico(LocalDate dia, int turnos, long ingresosCompletados, long ingresosPendientes) {
    }

    record ServicioDelRanking(UUID id, String nombre, int cantidad, long facturado) {
    }

    // comisionPct: la actual. comision: la suma de cada turno con su porcentaje; null si no hay ninguno definido.
    record RendimientoProfesional(UUID id, String nombre, boolean activo, int turnos, int realizados, int ausentes,
            long facturado, @Schema(types = {"number", "null"}) BigDecimal comisionPct,
            @Schema(types = {"integer", "null"}, format = "int64") Long comision) {
    }

    // diaSemana: 1 lunes … 7 domingo. hora: la de inicio, en hora del local.
    record HoraDemandada(int diaSemana, int hora, int turnos) {
    }

    // Los turnos terminados que nadie marcó, de cualquier fecha: no dependen del período, para que uno del mes pasado no
    // quede olvidado. total los cuenta todos; turnos trae los más recientes.
    record SinMarcar(int total, List<TurnoSinMarcar> turnos) {
    }

    // inicio en hora del local.
    record TurnoSinMarcar(UUID id,
            @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm") @Schema(type = "string", example = "2026-11-17T10:00") LocalDateTime inicio,
            String clienteNombre, String profesionalNombre, List<String> servicios, long total) {
    }
}
