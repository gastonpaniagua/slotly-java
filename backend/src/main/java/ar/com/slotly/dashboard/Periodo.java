package ar.com.slotly.dashboard;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import ar.com.slotly.error.ValidacionException;

// El rango de días que mira el dashboard, en el calendario del local, y contra qué se compara. Los dos extremos entran.
// comparable: la parte del período que ya transcurrió (hasta hoy). Se compara con los mismos días del período anterior:
// el 10 de diciembre, "este mes" se mide contra el 1 al 10 de noviembre, no contra noviembre entero. Si llega hasta hoy,
// DashboardService corta además los dos a la hora actual.
record Periodo(LocalDate desde, LocalDate hasta, Rango comparable, Rango anterior) {

    static final int MAXIMO_DE_DIAS = 366;

    record Rango(LocalDate desde, LocalDate hasta) {
    }

    // desde y hasta solo se usan (y son obligatorios) en el período personalizado.
    static Periodo de(String tipo, LocalDate desde, LocalDate hasta, LocalDate hoy) {
        return switch (tipo) {
            case "hoy" -> new Periodo(hoy, hoy, new Rango(hoy, hoy), new Rango(hoy.minusDays(1), hoy.minusDays(1)));
            case "semana" -> {
                LocalDate lunes = hoy.with(DayOfWeek.MONDAY);
                yield new Periodo(lunes, lunes.plusDays(6), new Rango(lunes, hoy),
                        new Rango(lunes.minusWeeks(1), hoy.minusWeeks(1)));
            }
            case "mes" -> {
                LocalDate primero = hoy.withDayOfMonth(1);
                // minusMonths ajusta los meses cortos: el 31 de marzo se compara hasta el 28 (o 29) de febrero.
                yield new Periodo(primero, ultimoDelMes(primero), new Rango(primero, hoy),
                        new Rango(primero.minusMonths(1), hoy.minusMonths(1)));
            }
            case "mes-pasado" -> {
                LocalDate primero = hoy.withDayOfMonth(1).minusMonths(1);
                LocalDate previo = primero.minusMonths(1);
                yield new Periodo(primero, ultimoDelMes(primero), new Rango(primero, ultimoDelMes(primero)),
                        new Rango(previo, ultimoDelMes(previo)));
            }
            case "personalizado" -> personalizado(desde, hasta, hoy);
            default -> throw new ValidacionException("periodo", "Ese período no existe.");
        };
    }

    private static Periodo personalizado(LocalDate desde, LocalDate hasta, LocalDate hoy) {
        if (desde == null || fueraDeCalendario(desde)) {
            throw new ValidacionException("desde", "Elegí desde qué día.");
        }
        if (hasta == null || fueraDeCalendario(hasta)) {
            throw new ValidacionException("hasta", "Elegí hasta qué día.");
        }
        if (hasta.isBefore(desde)) {
            throw new ValidacionException("hasta", "Tiene que ser igual o posterior al primer día.");
        }
        if (ChronoUnit.DAYS.between(desde, hasta) + 1 > MAXIMO_DE_DIAS) {
            throw new ValidacionException("hasta", "El rango puede tener hasta " + MAXIMO_DE_DIAS + " días.");
        }
        // Un rango que todavía no empezó no tiene con qué compararse.
        if (desde.isAfter(hoy)) {
            return new Periodo(desde, hasta, null, null);
        }
        LocalDate corte = hasta.isBefore(hoy) ? hasta : hoy;
        long dias = ChronoUnit.DAYS.between(desde, corte) + 1;
        return new Periodo(desde, hasta, new Rango(desde, corte), new Rango(desde.minusDays(dias), desde.minusDays(1)));
    }

    // Años imposibles (LocalDate acepta hasta el 999999999), que la base no puede guardar.
    private static boolean fueraDeCalendario(LocalDate dia) {
        return dia.getYear() < 2000 || dia.getYear() > 2100;
    }

    private static LocalDate ultimoDelMes(LocalDate dia) {
        return dia.withDayOfMonth(dia.lengthOfMonth());
    }

    long dias() {
        return ChronoUnit.DAYS.between(desde, hasta) + 1;
    }
}
