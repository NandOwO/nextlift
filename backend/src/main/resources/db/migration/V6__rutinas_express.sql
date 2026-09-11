-- Las sesiones express (POST /api/routines/express) se guardan como rutinas
-- de un solo dia porque el entrenamiento necesita un routine_day sobre el que
-- abrirse. Hasta ahora no habia forma de distinguirlas de las de verdad, y se
-- acumulaban en "Guardadas" como "Express: Torso", "Express: Pierna"...
--
-- Se marcan con una columna en vez de mirar el titulo: el titulo lo puede
-- cambiar quien quiera desde el editor.

ALTER TABLE routines ADD COLUMN IF NOT EXISTS is_express boolean NOT NULL DEFAULT false;

-- Las que ya existen se reconocen por el titulo que les puso el servidor.
UPDATE routines SET is_express = true WHERE title LIKE 'Express: %' AND is_express = false;

-- El listado filtra por usuario y esta marca en cada apertura de la pantalla.
CREATE INDEX IF NOT EXISTS ix_routines_usuario_express ON routines (user_id, is_express);
