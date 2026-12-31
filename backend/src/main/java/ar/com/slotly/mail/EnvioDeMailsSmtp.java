package ar.com.slotly.mail;

import java.io.UnsupportedEncodingException;

import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

// El envío de verdad, por SMTP (Gmail, por ahora). Los datos de la cuenta están en spring.mail.*.
class EnvioDeMailsSmtp implements EnvioDeMails {

    private final JavaMailSender correo;
    private final String remitente;

    EnvioDeMailsSmtp(JavaMailSender correo, String remitente) {
        this.correo = correo;
        this.remitente = remitente;
    }

    @Override
    public void enviar(Mail mail) {
        MimeMessage mensaje = correo.createMimeMessage();
        try {
            MimeMessageHelper armado = new MimeMessageHelper(mensaje, "UTF-8");
            armado.setFrom(remitente, enUnaLinea(mail.de()));
            armado.setTo(mail.para());
            armado.setSubject(enUnaLinea(mail.asunto()));
            armado.setText(mail.texto());
        } catch (MessagingException | UnsupportedEncodingException e) {
            throw new IllegalStateException("No se pudo armar el mail", e);
        }
        correo.send(mensaje);
    }

    @Override
    public boolean disponible() {
        return true;
    }

    // El nombre del local lo escribe el admin: un salto de línea ahí no puede agregar encabezados al mail.
    private static String enUnaLinea(String texto) {
        return texto.replaceAll("\\s+", " ").trim();
    }
}
