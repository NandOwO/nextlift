-- ===============================================================
-- V2 - INDICES DE RENDIMIENTO
-- ===============================================================
-- PostgreSQL NO indexa las claves foraneas automaticamente. Antes de esta
-- migracion el esquema publico tenia dos indices en total, asi que cada
-- consulta "dame lo de este usuario" era un sequential scan de la tabla
-- entera: el coste crecia con TODOS los usuarios de la app, no solo con
-- los datos del usuario que pregunta.
--
-- Se usa un bloque PL/pgSQL en lugar de CREATE INDEX suelto porque la base
-- arrastra deriva de `ddl-auto: update` (V1): algunas tablas y columnas se
-- crearon despues del volcado de referencia. El bloque comprueba que la
-- tabla y todas sus columnas existan antes de crear cada indice, de forma
-- que la migracion nunca falla por una columna ausente; simplemente avisa.
--
-- Nota: no se usa CREATE INDEX CONCURRENTLY porque Flyway ejecuta cada
-- migracion dentro de una transaccion y CONCURRENTLY no lo admite. Con el
-- volumen actual el bloqueo es de milisegundos.
-- ===============================================================

DO $$
DECLARE
    idx   RECORD;
    col   TEXT;
    faltan TEXT;
BEGIN
    FOR idx IN
        SELECT * FROM (VALUES
            -- Historial y calendario: el filtro es siempre user_id + orden por fecha
            ('workout_sessions', 'idx_ws_user_start',      ARRAY['user_id','start_time'], '(user_id, start_time DESC)', ''),
            -- Sesion activa: hay como mucho una por usuario, el indice parcial es diminuto
            ('workout_sessions', 'idx_ws_user_active',     ARRAY['user_id','is_completed'], '(user_id)', 'WHERE is_completed = false'),
            -- Series de una sesion (se recorren al serializar cada sesion)
            ('set_logs',         'idx_sl_session',         ARRAY['workout_session_id'], '(workout_session_id)', ''),
            -- "ultima serie de este ejercicio": filtro por ejercicio + orden por fecha
            ('set_logs',         'idx_sl_exercise_logged', ARRAY['exercise_id','logged_at'], '(exercise_id, logged_at DESC)', ''),
            -- Listado de rutinas del usuario
            ('routines',         'idx_routines_user',      ARRAY['user_id'], '(user_id)', ''),
            ('routine_days',     'idx_rd_routine',         ARRAY['routine_id'], '(routine_id)', ''),
            ('routine_exercises','idx_re_day',             ARRAY['routine_day_id'], '(routine_day_id)', ''),
            ('routine_exercises','idx_re_exercise',        ARRAY['exercise_id'], '(exercise_id)', ''),
            -- Metricas corporales y peso
            ('body_metrics',     'idx_bm_user_recorded',   ARRAY['user_id','recorded_at'], '(user_id, recorded_at DESC)', ''),
            ('user_metrics',     'idx_um_user_recorded',   ARRAY['user_id','recorded_at'], '(user_id, recorded_at DESC)', ''),
            ('weight_logs',      'idx_wl_user_date',       ARRAY['user_id','logged_date'], '(user_id, logged_date)', ''),
            -- Generador de rutinas: findByTargetMuscle / findByEquipment
            ('exercises',        'idx_ex_target',          ARRAY['target'], '(target)', ''),
            ('exercises',        'idx_ex_equipment',       ARRAY['equipment'], '(equipment)', '')
        ) AS t(tabla, nombre, columnas, definicion, filtro)
    LOOP
        IF to_regclass('public.' || idx.tabla) IS NULL THEN
            RAISE NOTICE 'omitido %: la tabla public.% no existe', idx.nombre, idx.tabla;
            CONTINUE;
        END IF;

        faltan := NULL;
        FOREACH col IN ARRAY idx.columnas LOOP
            IF NOT EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = idx.tabla AND column_name = col
            ) THEN
                faltan := COALESCE(faltan || ', ', '') || col;
            END IF;
        END LOOP;

        IF faltan IS NOT NULL THEN
            RAISE NOTICE 'omitido %: faltan columnas en %: %', idx.nombre, idx.tabla, faltan;
            CONTINUE;
        END IF;

        EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I %s %s',
                       idx.nombre, idx.tabla, idx.definicion, idx.filtro);
        RAISE NOTICE 'indice % listo sobre %', idx.nombre, idx.tabla;
    END LOOP;
END $$;


-- ---------------------------------------------------------------
-- Busqueda de ejercicios por nombre.
--
-- `findByNameContainingIgnoreCase` genera un ILIKE '%texto%'. Un btree no
-- sirve para eso: hace falta un indice trigram. Va en su propio bloque
-- porque depende de la extension pg_trgm; si no se puede habilitar, la
-- migracion continua y la busqueda sigue funcionando (solo que con scan).
-- ---------------------------------------------------------------
DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_trgm;
    CREATE INDEX IF NOT EXISTS idx_ex_name_trgm
        ON public.exercises USING gin (name gin_trgm_ops);

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'exercises' AND column_name = 'name_es'
    ) THEN
        CREATE INDEX IF NOT EXISTS idx_ex_name_es_trgm
            ON public.exercises USING gin (name_es gin_trgm_ops);
    END IF;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'indices trigram omitidos (pg_trgm no disponible): %', SQLERRM;
END $$;


-- ---------------------------------------------------------------
-- Estadisticas al dia para que el planificador use los indices nuevos.
-- ---------------------------------------------------------------
ANALYZE public.workout_sessions;
ANALYZE public.set_logs;
ANALYZE public.routines;
ANALYZE public.routine_days;
ANALYZE public.routine_exercises;
ANALYZE public.exercises;
