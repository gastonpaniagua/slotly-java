package ar.com.slotly;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

import ar.com.slotly.mail.EnvioDeMails;

// El "envío" de mails de los tests de integración (HU-54), como MensajesEnviadosDeTest: guarda lo que se mandó, puede
// fallar a propósito y puede hacer de servidor sin mail configurado.
public class MailsEnviadosDeTest implements EnvioDeMails {

    private final List<Mail> enviados = new CopyOnWriteArrayList<>();
    private final AtomicInteger fallasPendientes = new AtomicInteger();
    private volatile boolean disponible = true;

    @Override
    public void enviar(Mail mail) {
        if (fallasPendientes.getAndUpdate(n -> Math.max(0, n - 1)) > 0) {
            throw new IllegalStateException("El servidor de mail no respondió");
        }
        enviados.add(mail);
    }

    @Override
    public boolean disponible() {
        return disponible;
    }

    public List<Mail> enviados() {
        return List.copyOf(enviados);
    }

    public void fallarLosProximos(int veces) {
        fallasPendientes.set(veces);
    }

    public void sinConfigurar() {
        disponible = false;
    }

    public void reiniciar() {
        enviados.clear();
        fallasPendientes.set(0);
        disponible = true;
    }

    // Lo registra @IntegrationTest. @Primary: le gana al envío simulado (y a una cuenta real que haya en el .env).
    @TestConfiguration(proxyBeanMethods = false)
    public static class Config {

        @Bean
        @Primary
        MailsEnviadosDeTest mailsEnviadosDeTest() {
            return new MailsEnviadosDeTest();
        }
    }
}
