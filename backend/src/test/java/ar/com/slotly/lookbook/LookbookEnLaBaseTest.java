package ar.com.slotly.lookbook;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

import ar.com.slotly.BaseDeTest;
import ar.com.slotly.IntegrationTest;

// Las reglas del Lookbook que viven en la base (V14). Se prueban con SQL directo contra Postgres real.
@IntegrationTest
class LookbookEnLaBaseTest {

    @Autowired
    JdbcTemplate jdbc;

    UUID localId;
    UUID otroLocalId;

    @BeforeEach
    void prepararBase() {
        BaseDeTest.vaciar(jdbc);
        localId = crearLocal("test");
        otroLocalId = crearLocal("otro");
    }

    @Test
    @DisplayName("la revista arranca apagada, con los textos por defecto y el estilo Urban Dark")
    void revistaPorDefecto() {
        jdbc.update("INSERT INTO lookbook (local_id, creado_en, actualizado_en) VALUES (?, now(), now())", localId);

        var revista = jdbc.queryForMap("SELECT activo, nombre, titulo, estilo, texto_contraportada FROM lookbook");
        assertThat(revista).containsEntry("activo", false)
            .containsEntry("nombre", "THE LOOKBOOK")
            .containsEntry("titulo", "Encontrá tu próximo estilo.")
            .containsEntry("estilo", "urban_dark")
            .containsEntry("texto_contraportada", "Tu próximo estilo empieza acá.");
    }

    @Test
    @DisplayName("un local tiene una sola revista")
    void unaRevistaPorLocal() {
        jdbc.update("INSERT INTO lookbook (local_id, creado_en, actualizado_en) VALUES (?, now(), now())", localId);

        assertThatThrownBy(() -> jdbc.update(
                "INSERT INTO lookbook (local_id, creado_en, actualizado_en) VALUES (?, now(), now())", localId))
            .isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("lookbook_pkey");
    }

    @Test
    @DisplayName("HU-46 CA4: la revista solo acepta los tres estilos, que no tocan cómo giran las hojas")
    void soloLosTresEstilos() {
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO lookbook (local_id, estilo, creado_en, actualizado_en) VALUES (?, 'canvas', now(), now())
                """, localId))
            .isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("lookbook_estilo_check");
    }

    @Test
    @DisplayName("las fotos son rutas del mismo sitio: ni otra página ni javascript:")
    void fotosSoloDelMismoSitio() {
        UUID trabajo = crearTrabajo(localId, "Low Fade");

        insertarFoto(localId, trabajo, "/api/publico/imagenes/" + UUID.randomUUID(), "principal");

        for (String url : new String[] {"https://otro.com/foto.webp", "javascript:alert(1)", "//otro.com/foto.webp",
                "/foto.webp\"onerror=\"x"}) {
            assertThatThrownBy(() -> insertarFoto(localId, trabajo, url, "extra"))
                .as(url)
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("trabajo_foto_url_check");
        }
    }

    @Test
    @DisplayName("HU-44 CA4: la base rechaza un trabajo con un servicio, profesional o categoría de otro local")
    void relacionesDelMismoLocal() {
        UUID servicioAjeno = jdbc.queryForObject("""
                INSERT INTO servicio (local_id, nombre, duracion_min, precio) VALUES (?, 'Corte', 30, 8000) RETURNING id
                """, UUID.class, otroLocalId);
        UUID profesionalAjeno = jdbc.queryForObject(
                "INSERT INTO profesional (local_id, nombre) VALUES (?, 'Bruno') RETURNING id", UUID.class, otroLocalId);
        UUID categoriaAjena = crearCategoria(otroLocalId, "Degradés");

        assertThatThrownBy(() -> crearTrabajoCon("servicio_id", servicioAjeno))
            .isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("trabajo_local_id_servicio_id_fkey");
        assertThatThrownBy(() -> crearTrabajoCon("profesional_id", profesionalAjeno))
            .isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("trabajo_local_id_profesional_id_fkey");
        assertThatThrownBy(() -> crearTrabajoCon("categoria_id", categoriaAjena))
            .isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("trabajo_local_id_categoria_id_fkey");
    }

    @Test
    @DisplayName("HU-44 CA2: al borrar una categoría, sus trabajos quedan sin categoría (y siguen en su local)")
    void borrarCategoria() {
        UUID categoria = crearCategoria(localId, "Degradés");
        crearTrabajoCon("categoria_id", categoria);

        jdbc.update("DELETE FROM categoria_trabajo WHERE id = ?", categoria);

        var trabajo = jdbc.queryForMap("SELECT local_id, categoria_id FROM trabajo");
        assertThat(trabajo.get("categoria_id")).isNull();
        assertThat(trabajo.get("local_id")).isEqualTo(localId);
    }

    @Test
    @DisplayName("una categoría no se repite en el local aunque cambien las mayúsculas, pero puede estar en otro")
    void categoriaUnicaPorLocal() {
        crearCategoria(localId, "Barba");
        crearCategoria(otroLocalId, "Barba");

        assertThatThrownBy(() -> crearCategoria(localId, "barba"))
            .isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("categoria_trabajo_nombre_unico");
    }

    @Test
    @DisplayName("un trabajo tiene una sola foto principal, un solo antes y un solo después; extras, varias")
    void papelesDeLasFotos() {
        UUID trabajo = crearTrabajo(localId, "Mullet");
        insertarFoto(localId, trabajo, "/a.webp", "principal");
        insertarFoto(localId, trabajo, "/b.webp", "antes");
        insertarFoto(localId, trabajo, "/c.webp", "despues");
        insertarFoto(localId, trabajo, "/d.webp", "extra");
        insertarFoto(localId, trabajo, "/e.webp", "extra");

        for (String papel : new String[] {"principal", "antes", "despues"}) {
            assertThatThrownBy(() -> insertarFoto(localId, trabajo, "/f.webp", papel))
                .as(papel)
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("trabajo_foto_papel_unico");
        }
    }

    @Test
    @DisplayName("la foto de un trabajo es del mismo local, y se va con el trabajo")
    void fotosDelTrabajo() {
        UUID trabajo = crearTrabajo(localId, "Taper Fade");

        assertThatThrownBy(() -> insertarFoto(otroLocalId, trabajo, "/a.webp", "principal"))
            .isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("trabajo_foto_local_id_trabajo_id_fkey");

        insertarFoto(localId, trabajo, "/a.webp", "principal");
        jdbc.update("DELETE FROM trabajo WHERE id = ?", trabajo);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM trabajo_foto", Integer.class)).isZero();
    }

    @Test
    @DisplayName("HU-43 CA2: si se borra el trabajo, el turno se queda con el nombre y la foto copiados")
    void elTurnoConservaElEstilo() {
        UUID trabajo = crearTrabajo(localId, "French Crop");
        UUID turno = insertarTurno(localId, "reserva", trabajo, "French Crop", "/api/publico/imagenes/x");

        jdbc.update("DELETE FROM trabajo WHERE id = ?", trabajo);

        var estilo = jdbc.queryForMap("SELECT local_id, trabajo_id, estilo_nombre, estilo_foto_url FROM turno WHERE id = ?", turno);
        assertThat(estilo.get("trabajo_id")).isNull();
        assertThat(estilo).containsEntry("local_id", localId)
            .containsEntry("estilo_nombre", "French Crop")
            .containsEntry("estilo_foto_url", "/api/publico/imagenes/x");
    }

    @Test
    @DisplayName("un turno no puede tener el estilo de un trabajo de otro local")
    void estiloDeOtroLocal() {
        UUID trabajoAjeno = crearTrabajo(otroLocalId, "Buzz Cut");

        assertThatThrownBy(() -> insertarTurno(localId, "reserva", trabajoAjeno, "Buzz Cut", null))
            .isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("turno_local_id_trabajo_id_fkey");
    }

    @Test
    @DisplayName("un turno con trabajo o foto siempre tiene el nombre del estilo, y un bloqueo no tiene estilo")
    void estiloCoherente() {
        UUID trabajo = crearTrabajo(localId, "Burst Fade");

        assertThatThrownBy(() -> insertarTurno(localId, "reserva", trabajo, null, null))
            .isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("turno_estilo_con_nombre");
        assertThatThrownBy(() -> insertarTurno(localId, "reserva", null, null, "/a.webp"))
            .isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("turno_estilo_con_nombre");
        assertThatThrownBy(() -> insertarTurno(localId, "bloqueo", null, "Burst Fade", null))
            .isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("turno_bloqueo_sin_estilo");
    }

    private UUID crearLocal(String subdominio) {
        return jdbc.queryForObject("INSERT INTO local (nombre, subdominio) VALUES ('Local de test', ?) RETURNING id",
                UUID.class, subdominio);
    }

    private UUID crearCategoria(UUID local, String nombre) {
        return jdbc.queryForObject("INSERT INTO categoria_trabajo (local_id, nombre) VALUES (?, ?) RETURNING id",
                UUID.class, local, nombre);
    }

    private UUID crearTrabajo(UUID local, String nombre) {
        return jdbc.queryForObject("""
                INSERT INTO trabajo (local_id, nombre, creado_en, actualizado_en) VALUES (?, ?, now(), now()) RETURNING id
                """, UUID.class, local, nombre);
    }

    // Un trabajo del local de test con una relación (columna fija del test, no viene de afuera).
    private UUID crearTrabajoCon(String columna, UUID id) {
        return jdbc.queryForObject("INSERT INTO trabajo (local_id, nombre, " + columna + ", creado_en, actualizado_en) "
                + "VALUES (?, 'Low Fade', ?, now(), now()) RETURNING id", UUID.class, localId, id);
    }

    private void insertarFoto(UUID local, UUID trabajo, String url, String papel) {
        jdbc.update("INSERT INTO trabajo_foto (local_id, trabajo_id, url, papel) VALUES (?, ?, ?, ?)",
                local, trabajo, url, papel);
    }

    // Una reserva (con cliente) o un bloqueo de Ana, el martes a las 10, con el estilo que se pase.
    private UUID insertarTurno(UUID local, String tipo, UUID trabajo, String nombre, String foto) {
        UUID ana = jdbc.queryForObject("INSERT INTO profesional (local_id, nombre) VALUES (?, 'Ana') RETURNING id",
                UUID.class, local);
        UUID cliente = tipo.equals("bloqueo") ? null : jdbc.queryForObject(
                "INSERT INTO cliente (local_id, nombre) VALUES (?, 'Carla') RETURNING id", UUID.class, local);
        return jdbc.queryForObject("""
                INSERT INTO turno (local_id, profesional_id, cliente_id, tipo, estado, inicio, fin, ocupado_hasta,
                                   trabajo_id, estilo_nombre, estilo_foto_url)
                VALUES (?, ?, ?, ?, 'confirmado', '2026-12-22T10:00:00-03:00', '2026-12-22T10:45:00-03:00',
                        '2026-12-22T10:45:00-03:00', ?, ?, ?)
                RETURNING id
                """, UUID.class, local, ana, cliente, tipo, trabajo, nombre, foto);
    }
}
