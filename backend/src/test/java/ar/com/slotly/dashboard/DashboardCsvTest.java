package ar.com.slotly.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class DashboardCsvTest {

    @Test
    @DisplayName("un nombre que Excel tomaría como fórmula sale como texto")
    void formulas() {
        assertThat(DashboardCsv.celda("=1+1")).isEqualTo("'=1+1");
        assertThat(DashboardCsv.celda("@ana")).isEqualTo("'@ana");
        assertThat(DashboardCsv.celda("=HYPERLINK(\"x\";\"y\")")).isEqualTo("\"'=HYPERLINK(\"\"x\"\";\"\"y\"\")\"");
    }

    @Test
    @DisplayName("separadores y comillas se escapan; los decimales van con coma y un dato que falta, vacío")
    void valores() {
        assertThat(DashboardCsv.celda("Corte; barba")).isEqualTo("\"Corte; barba\"");
        assertThat(DashboardCsv.celda(6.7)).isEqualTo("6,7");
        assertThat(DashboardCsv.celda(new BigDecimal("40.00"))).isEqualTo("40");
        assertThat(DashboardCsv.celda(null)).isEmpty();
        assertThat(DashboardCsv.celda(-5L)).isEqualTo("-5");
    }
}
