package ar.com.slotly.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

// Sin un servicio de mail configurado: en desarrollo escribe el mail en la terminal de la API, para poder probar todo
// el flujo. En producción no está disponible, y no escribe nada: el texto lleva un link secreto.
class EnvioDeMailsSimulado implements EnvioDeMails {

    private static final Logger LOG = LoggerFactory.getLogger(EnvioDeMailsSimulado.class);

    private final boolean enProduccion;

    EnvioDeMailsSimulado(boolean enProduccion) {
        this.enProduccion = enProduccion;
    }

    @Override
    public void enviar(Mail mail) {
        if (enProduccion) {
            throw new IllegalStateException("Falta configurar el mail (SLOTLY_MAIL_USUARIO y SLOTLY_MAIL_CLAVE)");
        }
        LOG.info("[SIMULADO] Mail a {}\nAsunto: {}\n\n{}", mail.para(), mail.asunto(), mail.texto());
    }

    @Override
    public boolean disponible() {
        return !enProduccion;
    }
}
