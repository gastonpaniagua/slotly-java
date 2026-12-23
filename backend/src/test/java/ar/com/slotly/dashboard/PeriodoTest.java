package ar.com.slotly.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import ar.com.slotly.dashboard.Periodo.Rango;
import ar.com.slotly.error.ValidacionException;

class PeriodoTest {

    // Martes.
    private static final LocalDate HOY = LocalDate.of(2026, 11, 17);

    @ParameterizedTest
    @CsvSource({
            "hoy,        2026-11-17, 2026-11-17, 2026-11-17, 2026-11-16, 2026-11-16",
            "semana,     2026-11-16, 2026-11-22, 2026-11-17, 2026-11-09, 2026-11-10",
            "mes,        2026-11-01, 2026-11-30, 2026-11-17, 2026-10-01, 2026-10-17",
            "mes-pasado, 2026-10-01, 2026-10-31, 2026-10-31, 2026-09-01, 2026-09-30"})
    @DisplayName("cada período, y su comparación con los mismos días transcurridos del anterior")
    void predefinidos(String tipo, LocalDate desde, LocalDate hasta, LocalDate corte, LocalDate antesDesde, LocalDate antesHasta) {
        assertThat(Periodo.de(tipo, null, null, HOY)).isEqualTo(
                new Periodo(desde, hasta, new Rango(desde, corte), new Rango(antesDesde, antesHasta)));
    }

    @Test
    @DisplayName("el 31 de marzo se compara con todo febrero, que es más corto")
    void mesCorto() {
        assertThat(Periodo.de("mes", null, null, LocalDate.of(2027, 3, 31)).anterior())
                .isEqualTo(new Rango(LocalDate.of(2027, 2, 1), LocalDate.of(2027, 2, 28)));
    }

    @Test
    @DisplayName("personalizado: se compara con la misma cantidad de días de antes; si no empezó, con nada")
    void personalizado() {
        Periodo pasado = Periodo.de("personalizado", LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 10), HOY);
        assertThat(pasado.anterior()).isEqualTo(new Rango(LocalDate.of(2026, 10, 22), LocalDate.of(2026, 10, 31)));

        Periodo futuro = Periodo.de("personalizado", LocalDate.of(2026, 11, 18), LocalDate.of(2026, 11, 20), HOY);
        assertThat(futuro.anterior()).isNull();
    }

    @ParameterizedTest
    @CsvSource({
            "personalizado, ,           2026-11-10",
            "personalizado, 2026-11-10, ",
            "personalizado, 2026-11-10, 2026-11-09",
            "personalizado, 2025-01-01, 2026-01-02",
            "personalizado, +999999-01-01, +999999-01-02",
            "siempre,       2026-11-10, 2026-11-11"})
    @DisplayName("un rango incompleto, al revés, de más de 366 días o un período que no existe se rechazan")
    void invalidos(String tipo, LocalDate desde, LocalDate hasta) {
        assertThatThrownBy(() -> Periodo.de(tipo, desde, hasta, HOY)).isInstanceOf(ValidacionException.class);
    }
}
