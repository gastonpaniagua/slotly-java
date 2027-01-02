package ar.com.slotly.dashboard;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.stream.Collectors;

import ar.com.slotly.dashboard.Dashboard.Comparacion;
import ar.com.slotly.dashboard.Dashboard.Totales;

// El dashboard como CSV para Excel en español: separado con ";", decimales con coma y una marca (BOM) al principio, que
// es lo que Excel mira para saber que el archivo está en UTF-8 y no romper los acentos.
final class DashboardCsv {

    private static final String BOM = "\uFEFF";

    private final StringBuilder texto = new StringBuilder(BOM);

    private DashboardCsv() {
    }

    static byte[] de(String local, Dashboard datos) {
        DashboardCsv csv = new DashboardCsv();
        csv.armar(local, datos);
        return csv.texto.toString().getBytes(StandardCharsets.UTF_8);
    }

    private void armar(String local, Dashboard datos) {
        Totales t = datos.totales();
        fila("Local", local);
        fila("Desde", datos.desde());
        fila("Hasta", datos.hasta());
        fila();
        fila("Resumen", "Valor");
        fila("Ingresos completados", t.ingresosCompletados());
        fila("Ingresos estimados", t.ingresosEstimados());
        fila("Perdido por ausencias", t.perdidoPorAusencias());
        fila("Turnos", t.turnos());
        fila("Turnos completados", t.completados());
        fila("Ausentes", t.ausentes());
        fila("Turnos sin marcar", t.sinMarcar());
        fila("Cancelados", t.cancelados());
        fila("Ausentismo (%)", t.ausentismo());
        fila("Cancelación (%)", t.cancelacion());
        fila("Ticket promedio", t.ticketPromedio());
        fila("Clientes nuevos", datos.clientes().nuevos());
        fila("Clientes recurrentes", datos.clientes().recurrentes());
        Comparacion c = datos.comparacion();
        if (c != null) {
            fila();
            fila("Comparación", c.hastaAhora() ? "Período elegido (hasta ahora)" : "Período elegido",
                    c.desde() + " a " + c.hasta() + (c.hastaAhora() ? " (hasta la misma hora)" : ""));
            fila("Ingresos completados", c.actual().ingresosCompletados(), c.anterior().ingresosCompletados());
            fila("Ingresos estimados", c.actual().ingresosEstimados(), c.anterior().ingresosEstimados());
            fila("Turnos", c.actual().turnos(), c.anterior().turnos());
            fila("Ausentismo (%)", c.actual().ausentismo(), c.anterior().ausentismo());
            fila("Ticket promedio", c.actual().ticketPromedio(), c.anterior().ticketPromedio());
        }
        fila();
        fila("Profesional", "Turnos", "Realizados", "Ausentes", "Facturado", "Comisión actual (%)", "Comisión a pagar");
        datos.profesionales().forEach(p -> fila(p.nombre(), p.turnos(), p.realizados(), p.ausentes(), p.facturado(),
                p.comisionPct(), p.comision()));
        fila();
        fila("Servicio más pedido", "Cantidad", "Facturado");
        datos.servicios().forEach(s -> fila(s.nombre(), s.cantidad(), s.facturado()));
        fila();
        fila(datos.agrupacion().equals("semana") ? "Semana desde" : "Día", "Turnos", "Ingresos completados",
                "Ingresos pendientes");
        datos.grafico().forEach(p -> fila(p.dia(), p.turnos(), p.ingresosCompletados(), p.ingresosPendientes()));
    }

    private void fila(Object... celdas) {
        texto.append(Arrays.stream(celdas).map(DashboardCsv::celda).collect(Collectors.joining(";"))).append("\r\n");
    }

    static String celda(Object valor) {
        return switch (valor) {
            case null -> "";
            case Double numero -> decimal(BigDecimal.valueOf(numero));
            case BigDecimal numero -> decimal(numero);
            case String palabras -> escapar(palabras);
            default -> valor.toString();
        };
    }

    // 45.00 → 45 y 6.70 → 6,7
    private static String decimal(BigDecimal numero) {
        BigDecimal limpio = numero.stripTrailingZeros();
        return (limpio.scale() < 0 ? limpio.setScale(0, RoundingMode.UNNECESSARY) : limpio).toPlainString().replace('.', ',');
    }

    // Un nombre que empieza con =, +, - o @ Excel lo ejecuta como fórmula. Con un apóstrofo adelante lo toma como texto.
    private static String escapar(String palabras) {
        String seguro = !palabras.isEmpty() && "=+-@\t\r".indexOf(palabras.charAt(0)) >= 0 ? "'" + palabras : palabras;
        return seguro.matches("(?s).*[;\"\r\n].*") ? '"' + seguro.replace("\"", "\"\"") + '"' : seguro;
    }
}
