-- V18: cuándo se marcó la asistencia de un turno, y comisiones cerradas.

-- La primera vez que se marcó "vino" o "no vino". Permite corregir ese mismo día una marca hecha tarde, sobre un turno
-- de otro día (HU-30 CA3). NULL: sin marcar, o marcado antes de esta migración.
ALTER TABLE turno ADD COLUMN marcado_en timestamptz;

-- Los completados sin comisión copiada usaban la actual del profesional: cambiarla movía meses ya cerrados. Se copia la
-- que tienen hoy, así que ningún número cambia ahora. Desde acá, la API copia la comisión al definirla.
UPDATE turno t SET comision_pct = p.comision_pct
FROM profesional p
WHERE p.local_id = t.local_id AND p.id = t.profesional_id
  AND t.estado = 'completado' AND t.comision_pct IS NULL AND p.comision_pct IS NOT NULL;
