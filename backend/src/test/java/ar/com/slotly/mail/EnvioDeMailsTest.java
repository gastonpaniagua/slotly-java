package ar.com.slotly.mail;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Properties;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.mail.autoconfigure.MailSenderAutoConfiguration;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.mail.javamail.JavaMailSender;

import jakarta.mail.Message.RecipientType;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;

// HU-54: cómo sale un mail, sin mandar ninguno. Las cuentas son inventadas.
class EnvioDeMailsTest {

    private static final EnvioDeMails.Mail MAIL = new EnvioDeMails.Mail("Peluquería\r\nBcc: otro@ejemplo.com",
            "ana@ejemplo.com", "Recuperar tu contraseña\r\nBcc: otro@ejemplo.com", "Hola, acá va el link.");

    private final ApplicationContextRunner app = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(MailSenderAutoConfiguration.class))
            .withUserConfiguration(ConfiguracionDeMail.class)
            .withPropertyValues("spring.mail.host=smtp.ejemplo.com");

    @Test
    @DisplayName("HU-54: el mail lleva el nombre del local, y un salto de línea no agrega encabezados")
    void arma() throws Exception {
        JavaMailSender correo = mock(JavaMailSender.class);
        MimeMessage mensaje = new MimeMessage(Session.getInstance(new Properties()));
        when(correo.createMimeMessage()).thenReturn(mensaje);

        new EnvioDeMailsSmtp(correo, "slotly@ejemplo.com").enviar(MAIL);

        verify(correo).send(mensaje);
        mensaje.saveChanges();
        InternetAddress de = (InternetAddress) mensaje.getFrom()[0];
        assertThat(de.getAddress()).isEqualTo("slotly@ejemplo.com");
        assertThat(de.getPersonal()).isEqualTo("Peluquería Bcc: otro@ejemplo.com");
        assertThat(mensaje.getAllRecipients()).containsExactly(new InternetAddress("ana@ejemplo.com"));
        assertThat(mensaje.getRecipients(RecipientType.BCC)).isNull();
        assertThat(mensaje.getSubject()).isEqualTo("Recuperar tu contraseña Bcc: otro@ejemplo.com");
        assertThat(mensaje.getContent()).isEqualTo("Hola, acá va el link.");
    }

    @Test
    @DisplayName("HU-54: con la cuenta cargada sale por SMTP; sin ella, simulado")
    void eligeElEnvio() {
        app.withPropertyValues("spring.mail.username=slotly@ejemplo.com").run(contexto ->
                assertThat(contexto.getBean(EnvioDeMails.class)).isInstanceOf(EnvioDeMailsSmtp.class));
        app.withPropertyValues("spring.mail.username=").run(contexto -> {
            assertThat(contexto.getBean(EnvioDeMails.class)).isInstanceOf(EnvioDeMailsSimulado.class);
            assertThat(contexto.getBean(EnvioDeMails.class).disponible()).isTrue();
        });
    }

    @Test
    @DisplayName("HU-54: en producción sin la cuenta cargada no está disponible, y no manda ni escribe el link")
    void produccionSinConfigurar() {
        app.withPropertyValues("spring.profiles.active=prod").run(contexto -> {
            EnvioDeMails envio = contexto.getBean(EnvioDeMails.class);
            assertThat(envio.disponible()).isFalse();
            assertThatThrownBy(() -> envio.enviar(MAIL)).isInstanceOf(IllegalStateException.class)
                    .hasMessageNotContaining("ana@ejemplo.com");
        });
    }
}
