package ar.com.slotly.lookbook;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Component;

// Cuánto puede usar cada local del Lookbook. Por ahora, lo mismo para todos; cuando haya planes (PD-19), este es el
// único lugar que cambia: se busca el plan del local y se devuelven sus límites. La API los controla al crear o
// guardar, y el panel los muestra ("12 de 60 trabajos").
@Component
public class LimitesDelLookbook {

    static final List<String> ESTILOS = List.of("urban_dark", "minimal_light", "classic_barber");

    public record Limites(int maxTrabajos, int maxFotosPorTrabajo, int maxCategorias, List<String> estilos) {
    }

    public Limites delLocal(UUID localId) {
        return new Limites(60, 4, 30, ESTILOS);
    }
}
