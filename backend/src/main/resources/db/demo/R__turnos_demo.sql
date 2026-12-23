-- Turnos de ejemplo para ver el Dashboard Pro con datos. Solo en los perfiles dev y demo.
-- Repetible. Flyway corre las repetibles por orden alfabético de descripción: "turnos demo" va después de "datos demo",
-- que crea el local, los profesionales y los servicios que se usan acá.
-- Solo turnos pasados (los últimos 75 días, contados desde que corre): no ocupan horarios que alguien quiera reservar.

-- demo queda en Pro y otra en Base, para comparar las dos vistas.
UPDATE local SET plan = 'pro' WHERE id = '10000000-0000-0000-0000-000000000001';
UPDATE profesional SET comision_pct = 45
WHERE id = '30000000-0000-0000-0000-000000000002' AND comision_pct IS NULL;

-- 24 clientes ficticios, con teléfonos de juguete (ids con 6).
INSERT INTO cliente (id, local_id, nombre, telefono)
SELECT ('60000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid, '10000000-0000-0000-0000-000000000001',
       (ARRAY['Lucía', 'Martín', 'Sofía', 'Diego', 'Carla', 'Nicolás', 'Julieta', 'Tomás', 'Valentina', 'Federico',
              'Camila', 'Joaquín', 'Paula', 'Ezequiel', 'Agustina', 'Franco', 'Micaela', 'Gonzalo', 'Rocío', 'Matías',
              'Florencia', 'Ignacio', 'Daniela', 'Leandro'])[n] || ' (demo)',
       '+54935340001' || lpad(n::text, 2, '0')
FROM generate_series(1, 24) n
ON CONFLICT DO NOTHING;

-- Un turno posible por día abierto (martes a sábado), profesional y hora. El azar sale de un hash del día: siempre da lo
-- mismo. Los que se pisan con un turno que ya existe se saltean (ON CONFLICT con el constraint de exclusión).
WITH posibles AS (
    SELECT d::date AS dia, p.profesional, h.hora,
           abs(hashtext(d::date::text || p.profesional || h.hora)) AS azar
    FROM generate_series(current_date - 75, current_date - 1, interval '1 day') d
    CROSS JOIN (VALUES ('30000000-0000-0000-0000-000000000001'), ('30000000-0000-0000-0000-000000000002')) p (profesional)
    CROSS JOIN (VALUES ('10:00', 45), ('11:30', 55), ('16:00', 50), ('17:30', 75), ('18:45', 90)) h (hora, demanda)
    WHERE extract(isodow FROM d) BETWEEN 2 AND 6
      -- Los viernes y sábados se llenan más.
      AND abs(hashtext('lugar' || d::date::text || p.profesional || h.hora)) % 100
          < h.demanda - 15 + CASE WHEN extract(isodow FROM d) >= 5 THEN 25 ELSE 0 END
), elegidos AS (
    SELECT gen_random_uuid() AS id, dia, hora, profesional, azar,
           CASE WHEN azar % 10 < 5 THEN '20000000-0000-0000-0000-000000000001'
                WHEN azar % 10 < 8 THEN '20000000-0000-0000-0000-000000000003'
                WHEN profesional LIKE '%1' THEN '20000000-0000-0000-0000-000000000004'
                ELSE '20000000-0000-0000-0000-000000000002' END::uuid AS servicio,
           -- Los clientes con número más alto aparecen recién en las últimas semanas: así hay nuevos y recurrentes.
           1 + (azar / 100) % (24 - least(12, (current_date - dia) / 6)) AS cliente,
           CASE WHEN dia >= current_date - 5 AND azar % 3 = 0 THEN 'confirmado'
                WHEN (azar / 7) % 100 < 8 THEN 'ausente'
                WHEN (azar / 7) % 100 < 15 THEN 'cancelado'
                ELSE 'completado' END AS estado
    FROM posibles
), con_servicio AS MATERIALIZED (
    SELECT e.*, s.duracion_min, s.precio, (e.dia + e.hora::time) AT TIME ZONE l.zona_horaria AS inicio
    FROM elegidos e
    JOIN servicio s ON s.id = e.servicio
    JOIN local l ON l.id = s.local_id
), guardados AS (
    INSERT INTO turno (id, local_id, profesional_id, cliente_id, tipo, estado, inicio, fin, ocupado_hasta, comision_pct)
    SELECT c.id, '10000000-0000-0000-0000-000000000001', c.profesional::uuid,
           ('60000000-0000-0000-0000-' || lpad(c.cliente::text, 12, '0'))::uuid, 'manual', c.estado, c.inicio,
           c.inicio + make_interval(mins => c.duracion_min), c.inicio + make_interval(mins => c.duracion_min),
           CASE WHEN c.estado = 'completado' AND c.profesional LIKE '%2' THEN 45 END
    FROM con_servicio c
    ON CONFLICT DO NOTHING
    RETURNING id
)
INSERT INTO turno_servicio (local_id, turno_id, servicio_id, duracion_min, precio)
SELECT '10000000-0000-0000-0000-000000000001', c.id, c.servicio, c.duracion_min, c.precio
FROM con_servicio c JOIN guardados g ON g.id = c.id;
