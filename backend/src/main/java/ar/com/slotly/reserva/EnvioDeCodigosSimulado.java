package ar.com.slotly.reserva;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

import ar.com.slotly.cliente.Telefonos;

// El envío simulado: en vez de mandar un mensaje, escribe el código en la terminal de la API para poder probar
// el flujo en desarrollo. En producción (perfil prod, también la demo) no escribe el código ni el teléfono completo:
// con ellos, quien lea los logs entraría a los turnos del cliente. El envío real (PD-08) lo va a reemplazar.
@Component
class EnvioDeCodigosSimulado implements EnvioDeCodigos {

    private static final Logger LOG = LoggerFactory.getLogger(EnvioDeCodigosSimulado.class);

    private final boolean enProduccion;

    EnvioDeCodigosSimulado(Environment entorno) {
        this.enProduccion = entorno.acceptsProfiles(Profiles.of("prod"));
    }

    @Override
    public void enviar(String telefono, String codigo) {
        if (enProduccion) {
            LOG.info("[SIMULADO] Código para {} (oculto en producción)", Telefonos.ocultar(telefono));
            return;
        }
        LOG.info("[SIMULADO] Código para {}: {}", telefono, codigo);
    }
}
