package ar.com.slotly.mensaje;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.mock.env.MockEnvironment;

// Seguridad: lo que el envío simulado deja en los logs según el perfil.
@ExtendWith(OutputCaptureExtension.class)
class EnvioDeMensajesSimuladoTest {

    private static final String TELEFONO = "+5491123456789";
    private static final String TEXTO = "Hola, Lucía. Para ver tu turno: https://demo.ejemplo.com/turno/1#t=token-secreto";

    @Test
    @DisplayName("Seguridad: en producción (también en la demo) el log no lleva el texto con el link ni el teléfono completo")
    void enProduccionNoEscribeLoSecreto(CapturedOutput salida) {
        MockEnvironment entorno = new MockEnvironment();
        entorno.setActiveProfiles("prod", "demo");

        new EnvioDeMensajesSimulado(entorno).enviar(TELEFONO, TEXTO);

        assertThat(salida.getAll()).contains("[SIMULADO]", "…789").doesNotContain(TEXTO, "token-secreto", "Lucía", "23456789");
    }

    @Test
    @DisplayName("En desarrollo se sigue viendo completo, para poder probar el flujo")
    void enDesarrolloSeVe(CapturedOutput salida) {
        MockEnvironment entorno = new MockEnvironment();
        entorno.setActiveProfiles("dev");

        new EnvioDeMensajesSimulado(entorno).enviar(TELEFONO, TEXTO);

        assertThat(salida.getAll()).contains(TELEFONO, TEXTO);
    }
}
