-- V14: Lookbook de la v1.1 (Etapa 10, HU-40 a HU-47, D12 y D13). La revista de cada local, sus categorías, sus
-- trabajos con fotos, y el estilo que el cliente eligió con "Quiero este corte", guardado en el turno.
-- Como en el resto del modelo, todo lo que se relaciona entre locales usa claves foráneas compuestas (local_id, x_id):
-- la base rechaza un trabajo del local A con un servicio, profesional o categoría del local B (HU-44 CA4).

-- Las URLs de fotos son siempre rutas del mismo sitio (/api/publico/imagenes/... o los archivos de la demo): nunca
-- otra página ni "javascript:". Así un dato mal cargado no puede llevar a ningún lado (protección contra XSS).

-- Configuración de la revista: a lo sumo una por local, por eso la clave es el local. Arranca apagada.
CREATE TABLE lookbook (
    local_id             uuid PRIMARY KEY REFERENCES local(id),
    activo               boolean NOT NULL DEFAULT false,
    nombre               text NOT NULL DEFAULT 'THE LOOKBOOK' CHECK (char_length(nombre) BETWEEN 1 AND 40),
    titulo               text NOT NULL DEFAULT 'Encontrá tu próximo estilo.' CHECK (char_length(titulo) BETWEEN 1 AND 80),
    subtitulo            text DEFAULT 'Cortes reales. Estilos únicos. Inspirate con nuestros trabajos.'
                              CHECK (char_length(subtitulo) BETWEEN 1 AND 160),
    edicion              text CHECK (char_length(edicion) BETWEEN 1 AND 20),
    lema                 text CHECK (char_length(lema) BETWEEN 1 AND 80),
    portada_url          text CHECK (char_length(portada_url) <= 300 AND portada_url ~ '^/[A-Za-z0-9_.-][A-Za-z0-9/_.-]*$'),
    -- Cambia la estética, nunca cómo giran las hojas (HU-46 CA4).
    estilo               text NOT NULL DEFAULT 'urban_dark' CHECK (estilo IN ('urban_dark', 'minimal_light', 'classic_barber')),
    -- Opcionales: sin color, los del estilo.
    color_principal      text CHECK (color_principal ~ '^#[0-9a-f]{6}$'),
    color_fondo          text CHECK (color_fondo ~ '^#[0-9a-f]{6}$'),
    color_texto          text CHECK (color_texto ~ '^#[0-9a-f]{6}$'),
    texto_contraportada  text NOT NULL DEFAULT 'Tu próximo estilo empieza acá.'
                              CHECK (char_length(texto_contraportada) BETWEEN 1 AND 160),
    creado_en            timestamptz NOT NULL,
    actualizado_en       timestamptz NOT NULL
);

-- Categorías propias de cada local (Degradés, Color, Peinados...). No se cargan solas (HU-44 CA2).
CREATE TABLE categoria_trabajo (
    id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    local_id  uuid NOT NULL REFERENCES local(id),
    nombre    text NOT NULL CHECK (char_length(nombre) BETWEEN 1 AND 40),
    orden     integer NOT NULL DEFAULT 0,

    UNIQUE (local_id, id)
);

-- "Barba" y "barba" son la misma categoría.
CREATE UNIQUE INDEX categoria_trabajo_nombre_unico ON categoria_trabajo (local_id, lower(nombre));

CREATE TABLE trabajo (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    local_id        uuid NOT NULL REFERENCES local(id),
    nombre          text NOT NULL CHECK (char_length(nombre) BETWEEN 1 AND 60),
    descripcion     text CHECK (char_length(descripcion) <= 280),
    categoria_id    uuid,
    profesional_id  uuid,
    -- El precio y la duración no se copian: la revista los lee del servicio, así siempre están al día (HU-41 CA2).
    servicio_id     uuid,
    -- automatica: la composición sale de las fotos que tenga (HU-41 CA3).
    composicion     text NOT NULL DEFAULT 'automatica'
                         CHECK (composicion IN ('automatica', 'completa', 'superior', 'detalles', 'antes_despues')),
    orden           integer NOT NULL DEFAULT 0,
    publicado       boolean NOT NULL DEFAULT false,
    destacado       boolean NOT NULL DEFAULT false,
    -- Contenido ilustrativo de la demo: se muestra con ese cartel, nunca como trabajo real del local.
    demo            boolean NOT NULL DEFAULT false,
    creado_en       timestamptz NOT NULL,
    actualizado_en  timestamptz NOT NULL,

    UNIQUE (local_id, id),

    -- Si se borra la categoría, el profesional o el servicio, el trabajo sigue, sin eso. "SET NULL (columna)" vacía
    -- solo esa columna: sin la lista, Postgres intentaría vaciar también local_id.
    FOREIGN KEY (local_id, categoria_id) REFERENCES categoria_trabajo (local_id, id) ON DELETE SET NULL (categoria_id),
    FOREIGN KEY (local_id, profesional_id) REFERENCES profesional (local_id, id) ON DELETE SET NULL (profesional_id),
    FOREIGN KEY (local_id, servicio_id) REFERENCES servicio (local_id, id) ON DELETE SET NULL (servicio_id)
);

-- La revista y el panel los listan por local y en el orden del admin.
CREATE INDEX trabajo_local_orden ON trabajo (local_id, orden);

-- El máximo de fotos por trabajo no está acá: es un límite del plan (PD-19) y lo controla la API.
CREATE TABLE trabajo_foto (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    local_id           uuid NOT NULL,
    trabajo_id         uuid NOT NULL,
    url                text NOT NULL CHECK (char_length(url) <= 300 AND url ~ '^/[A-Za-z0-9_.-][A-Za-z0-9/_.-]*$'),
    orden              integer NOT NULL DEFAULT 0,
    papel              text NOT NULL DEFAULT 'extra' CHECK (papel IN ('principal', 'extra', 'antes', 'despues')),
    -- Qué parte de la foto se ve cuando se recorta (HU-45 CA4), en % horizontal y vertical: 50/50 es el centro.
    encuadre_x         smallint NOT NULL DEFAULT 50 CHECK (encuadre_x BETWEEN 0 AND 100),
    encuadre_y         smallint NOT NULL DEFAULT 50 CHECK (encuadre_y BETWEEN 0 AND 100),
    texto_alternativo  text CHECK (char_length(texto_alternativo) BETWEEN 1 AND 120),

    -- Al borrar el trabajo se van sus fotos (las imágenes de la tabla imagen las borra la API, HU-45 CA6).
    FOREIGN KEY (local_id, trabajo_id) REFERENCES trabajo (local_id, id) ON DELETE CASCADE
);

-- Una sola principal, un solo "antes" y un solo "después" por trabajo; extras, varias.
CREATE UNIQUE INDEX trabajo_foto_papel_unico ON trabajo_foto (trabajo_id, papel) WHERE papel <> 'extra';

-- El estilo elegido con "Quiero este corte" (HU-42, HU-43). El nombre y la foto se copian al reservar, igual que el
-- precio en turno_servicio: si el admin edita o borra el trabajo, el turno no pierde la referencia.
ALTER TABLE turno
    ADD COLUMN trabajo_id       uuid,
    ADD COLUMN estilo_nombre    text CHECK (char_length(estilo_nombre) BETWEEN 1 AND 60),
    ADD COLUMN estilo_foto_url  text CHECK (char_length(estilo_foto_url) <= 300 AND estilo_foto_url ~ '^/[A-Za-z0-9_.-][A-Za-z0-9/_.-]*$'),
    ADD FOREIGN KEY (local_id, trabajo_id) REFERENCES trabajo (local_id, id) ON DELETE SET NULL (trabajo_id),
    -- Con trabajo o foto, siempre hay nombre (al borrar el trabajo queda el nombre, nunca una foto sin nombre).
    ADD CONSTRAINT turno_estilo_con_nombre
        CHECK ((trabajo_id IS NULL AND estilo_foto_url IS NULL) OR estilo_nombre IS NOT NULL),
    -- Un bloqueo no es un corte.
    ADD CONSTRAINT turno_bloqueo_sin_estilo CHECK (tipo <> 'bloqueo' OR estilo_nombre IS NULL);
