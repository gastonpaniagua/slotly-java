package ar.com.slotly.mail;

// Por dónde salen los mails (HU-54). Cambiar Gmail por otro servicio es cambiar la implementación o las variables
// SLOTLY_MAIL_*, sin tocar a quien lo usa. Si no se pudo mandar, tira una excepción y quien llama lo reintenta.
public interface EnvioDeMails {

    // de: el nombre que ve quien lo recibe (el del local). La dirección es la de la configuración.
    record Mail(String de, String para, String asunto, String texto) {
    }

    void enviar(Mail mail);

    // false en producción sin el mail configurado: ofrecer "te mandamos un link" sería mentira.
    boolean disponible();
}
