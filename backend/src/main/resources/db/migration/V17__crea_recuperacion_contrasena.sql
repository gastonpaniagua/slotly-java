-- V17: "Olvidé mi contraseña" del panel (HU-54). Cada fila es un pedido, y también la cola del envío: el link se
-- inventa recién al mandar el mail, y acá queda solo su hash. Quien vea esta tabla no puede armar el link.

CREATE TABLE recuperacion_contrasena (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    -- El local no se repite acá: es el del usuario.
    usuario_id    uuid NOT NULL REFERENCES usuario(id),
    -- pendiente: falta mandar el mail. enviada: el link sirve hasta vence_en. usada: con ese link se cambió la
    -- contraseña. anulada: la contraseña se cambió por otro lado o el usuario se dio de baja. fallida: no se pudo mandar.
    estado        text NOT NULL DEFAULT 'pendiente'
                  CHECK (estado IN ('pendiente', 'enviada', 'usada', 'anulada', 'fallida')),
    intentos      int NOT NULL DEFAULT 0,
    -- Cuándo toca mandarlo (o reintentarlo).
    enviar_en     timestamptz NOT NULL,
    token_hash    text UNIQUE,
    vence_en      timestamptz,
    creada_en     timestamptz NOT NULL,
    enviada_en    timestamptz,
    usada_en      timestamptz,

    CHECK (estado <> 'enviada' OR (token_hash IS NOT NULL AND vence_en IS NOT NULL)),
    CHECK ((estado = 'usada') = (usada_en IS NOT NULL))
);

-- Los de un usuario: el tope por hora y anular los que queden.
CREATE INDEX recuperacion_usuario ON recuperacion_contrasena (usuario_id, creada_en DESC);
-- Los que falta mandar.
CREATE INDEX recuperacion_pendiente ON recuperacion_contrasena (enviar_en) WHERE estado = 'pendiente';
