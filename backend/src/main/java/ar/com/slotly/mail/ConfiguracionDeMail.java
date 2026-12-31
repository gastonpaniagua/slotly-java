package ar.com.slotly.mail;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.mail.javamail.JavaMailSender;

// Con la cuenta de mail cargada (SLOTLY_MAIL_USUARIO) los mails salen de verdad; sin ella, el envío simulado.
@Configuration
class ConfiguracionDeMail {

    @Bean
    EnvioDeMails envioDeMails(ObjectProvider<JavaMailSender> correo, Environment entorno,
            @Value("${spring.mail.username:}") String usuario, @Value("${slotly.mail.remitente:}") String remitente) {
        if (usuario.isBlank()) {
            return new EnvioDeMailsSimulado(entorno.acceptsProfiles(Profiles.of("prod")));
        }
        return new EnvioDeMailsSmtp(correo.getObject(), remitente.isBlank() ? usuario : remitente);
    }
}
