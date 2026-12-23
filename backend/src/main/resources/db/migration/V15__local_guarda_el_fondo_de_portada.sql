-- V15: fondo de la portada de la web de cada local (color liso o una foto suya). Cada local tiene el suyo.
-- Los locales que ya existen quedan en 'color': su web se ve igual que antes.

ALTER TABLE local
    ADD COLUMN fondo_portada  text NOT NULL DEFAULT 'color' CHECK (fondo_portada IN ('color', 'foto')),
    -- La foto no es la tapa de la revista (lookbook.portada_url). Se conserva aunque el local vuelva a 'color'.
    -- Como en V14, solo rutas del mismo sitio: nunca otra página ni "javascript:".
    ADD COLUMN fondo_foto_url text CHECK (char_length(fondo_foto_url) <= 300
                                          AND fondo_foto_url ~ '^/[A-Za-z0-9_.-][A-Za-z0-9/_.-]*$'),
    ADD CONSTRAINT local_fondo_con_foto CHECK (fondo_portada = 'color' OR fondo_foto_url IS NOT NULL);
