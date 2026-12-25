package ar.com.slotly.mensaje;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

import ar.com.slotly.cliente.Telefonos;

// El envío simulado de la v1: en vez de mandar un WhatsApp, escribe el mensaje en la terminal de la API para poder
// probar todo el flujo en desarrollo. En producción (perfil prod, también la demo) no escribe el texto ni el teléfono
// completo: el texto lleva el nombre del cliente y el link secreto de su turno.
@Component
class EnvioDeMensajesSimulado implements EnvioDeMensajes {

    private static final Logger LOG = LoggerFactory.getLogger(EnvioDeMensajesSimulado.class);

    private final boolean enProduccion;

    EnvioDeMensajesSimulado(Environment entorno) {
        this.enProduccion = entorno.acceptsProfiles(Profiles.of("prod"));
    }

    @Override
    public void enviar(String telefono, String texto) {
        if (enProduccion) {
            LOG.info("[SIMULADO] WhatsApp a {} (texto oculto en producción)", Telefonos.ocultar(telefono));
            return;
        }
        LOG.info("[SIMULADO] WhatsApp a {}: {}", telefono, texto);
    }
}
