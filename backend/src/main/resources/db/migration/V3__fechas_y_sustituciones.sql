-- ===============================================================
-- V3 - FECHAS CON ZONA HORARIA Y SUSTITUCIONES POR SESION
-- ===============================================================

-- ---------------------------------------------------------------
-- 1. timestamp -> timestamptz
--
-- Las columnas que creo `ddl-auto: update` quedaron como
-- `timestamp without time zone`, es decir, una fecha y una hora sin
-- referencia a ninguna zona. El cliente no podia saber a que momento real
-- correspondian, y el frontend acabo pegando una "Z" al final de la cadena
-- para forzar que se interpretaran como UTC.
--
-- >>> SUPUESTO IMPORTANTE, REVISALO ANTES DE EJECUTAR <<<
-- Los valores existentes los escribio la JVM con LocalDateTime.now(), es
-- decir, en la zona horaria del equipo que ejecutaba el backend. Se asume
-- 'Europe/Madrid'. Si desarrollaste en otra zona, cambia la constante de
-- abajo: es el unico sitio donde aparece.
--
-- Para deshacer:  ALTER TABLE x ALTER COLUMN c TYPE timestamp
--                 USING c AT TIME ZONE 'Europe/Madrid';
-- ---------------------------------------------------------------

DO $$
DECLARE
    zona_origen CONSTANT TEXT := 'Europe/Madrid';
    col RECORD;
    tipo_actual TEXT;
BEGIN
    FOR col IN
        SELECT * FROM (VALUES
            ('workout_sessions', 'start_time'),
            ('workout_sessions', 'end_time'),
            ('set_logs',         'logged_at'),
            ('body_metrics',     'recorded_at')
        ) AS t(tabla, columna)
    LOOP
        SELECT data_type INTO tipo_actual
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = col.tabla AND column_name = col.columna;

        IF tipo_actual IS NULL THEN
            RAISE NOTICE 'omitido %.%: no existe', col.tabla, col.columna;
            CONTINUE;
        END IF;

        IF tipo_actual = 'timestamp with time zone' THEN
            RAISE NOTICE 'omitido %.%: ya es timestamptz', col.tabla, col.columna;
            CONTINUE;
        END IF;

        -- AT TIME ZONE sobre un timestamp naive lo interpreta EN esa zona y
        -- devuelve el instante absoluto equivalente.
        EXECUTE format(
            'ALTER TABLE public.%I ALTER COLUMN %I TYPE timestamptz USING %I AT TIME ZONE %L',
            col.tabla, col.columna, col.columna, zona_origen);
        RAISE NOTICE 'convertida %.% a timestamptz (origen %)', col.tabla, col.columna, zona_origen;
    END LOOP;
END $$;


-- ---------------------------------------------------------------
-- 2. Sustituciones de ejercicio dentro de una sesion
--
-- Cambiar un ejercicio a mitad de entrenamiento reescribia el
-- routine_exercises de la plantilla (la rutina quedaba modificada para
-- siempre) y reasignaba los set_logs ya registrados, falseando el historico.
-- Ahora la sustitucion vive aqui y no toca ni la plantilla ni el historico.
-- ---------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.session_exercise_swaps (
    id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workout_session_id      uuid NOT NULL,
    original_exercise_id    uuid NOT NULL,
    replacement_exercise_id uuid NOT NULL,
    created_at              timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT fk_swap_sesion FOREIGN KEY (workout_session_id)
        REFERENCES public.workout_sessions (id) ON DELETE CASCADE,
    CONSTRAINT fk_swap_original FOREIGN KEY (original_exercise_id)
        REFERENCES public.exercises (id),
    CONSTRAINT fk_swap_reemplazo FOREIGN KEY (replacement_exercise_id)
        REFERENCES public.exercises (id),

    -- Un ejercicio de la plantilla solo puede sustituirse una vez por sesion.
    CONSTRAINT uk_swap_sesion_ejercicio UNIQUE (workout_session_id, original_exercise_id)
);

CREATE INDEX IF NOT EXISTS idx_swap_sesion
    ON public.session_exercise_swaps (workout_session_id);


-- ---------------------------------------------------------------
-- 3. Columnas que el codigo ya mapea y conviene asegurar
--
-- exercises.body_part y routine_exercises.superset_group_id existian en el
-- esquema pero no estaban mapeadas en Java. Se comprueban aqui para que
-- `ddl-auto: validate` no falle en instalaciones donde falten.
-- ---------------------------------------------------------------

ALTER TABLE public.exercises
    ADD COLUMN IF NOT EXISTS body_part text;

ALTER TABLE public.routine_exercises
    ADD COLUMN IF NOT EXISTS superset_group_id uuid;
