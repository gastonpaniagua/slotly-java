-- V19: apariencia del panel de cada local (color propio y modo claro u oscuro). La web pública no la usa.
-- Los locales que ya existen quedan con el color de su web y en modo claro.

ALTER TABLE local
    -- NULL: el panel usa el mismo color que la web (color_acento), y lo sigue si cambia.
    ADD COLUMN color_panel text CHECK (color_panel ~ '^#[0-9a-f]{6}$'),
    -- 'auto': como esté configurado el dispositivo de cada uno.
    ADD COLUMN modo_panel  text NOT NULL DEFAULT 'claro' CHECK (modo_panel IN ('claro', 'oscuro', 'auto'));
