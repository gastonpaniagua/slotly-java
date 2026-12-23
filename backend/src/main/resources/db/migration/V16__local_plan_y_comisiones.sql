-- V16: plan de cada local (base o pro), comisión de los profesionales e índices para el Dashboard Pro.

-- El plan lo define Slotly, no el dueño: ningún endpoint del panel lo cambia. Los locales que ya existen quedan en 'base'.
ALTER TABLE local
    ADD COLUMN plan text NOT NULL DEFAULT 'base' CHECK (plan IN ('base', 'pro'));

-- Porcentaje de lo facturado que cobra el profesional. NULL: sin definir (no es lo mismo que 0).
ALTER TABLE profesional
    ADD COLUMN comision_pct numeric(5,2) CHECK (comision_pct BETWEEN 0 AND 100);

-- El porcentaje vigente cuando se marcó "vino", copiado como el precio en turno_servicio: cambiar la comisión de un
-- profesional no toca lo ya cerrado. NULL en los turnos completados antes de definirla: usan la actual.
ALTER TABLE turno
    ADD COLUMN comision_pct numeric(5,2) CHECK (comision_pct BETWEEN 0 AND 100);

-- Los turnos de un local en un rango de fechas (resumen y dashboard).
CREATE INDEX turno_local_inicio ON turno (local_id, inicio) WHERE tipo <> 'bloqueo';
-- Los turnos de un cliente, para saber si es nuevo o ya venía.
CREATE INDEX turno_cliente_inicio ON turno (cliente_id, inicio) WHERE cliente_id IS NOT NULL;
-- El turno que reemplazó a otro: distingue una cancelación de una reprogramación.
CREATE INDEX turno_reprogramado_de ON turno (reprogramado_de_id) WHERE reprogramado_de_id IS NOT NULL;
