package ar.com.slotly.reserva;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.mock.env.MockEnvironment;

// Seguridad: lo que el envío simulado deja en los logs según el perfil.
@ExtendWith(OutputCaptureExtension.class)
class EnvioDeCodigosSimuladoTest {

    private static final String TELEFONO = "+5491123456789";
    private static final String CODIGO = "407318";

    @Test
    @DisplayName("Seguridad: en producción (también en la demo) el log no lleva el código ni el teléfono completo")
    void enProduccionNoEscribeLoSecreto(CapturedOutput salida) {
        MockEnvironment entorno = new MockEnvironment();
        entorno.setActiveProfiles("prod", "demo");

        new EnvioDeCodigosSimulado(entorno).enviar(TELEFONO, CODIGO);

        assertThat(salida.getAll()).contains("[SIMULADO]", "…789").doesNotContain(CODIGO, "23456789");
    }

    @Test
    @DisplayName("En desarrollo se sigue viendo completo, para poder probar el flujo")
    void enDesarrolloSeVe(CapturedOutput salida) {
        MockEnvironment entorno = new MockEnvironment();
        entorno.setActiveProfiles("dev");

        new EnvioDeCodigosSimulado(entorno).enviar(TELEFONO, CODIGO);

        assertThat(salida.getAll()).contains(TELEFONO, CODIGO);
    }
}
