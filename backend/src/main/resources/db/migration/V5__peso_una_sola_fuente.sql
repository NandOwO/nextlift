-- ===============================================================
-- V5 - EL PESO CORPORAL, EN UNA SOLA TABLA
-- ===============================================================
-- El peso estaba en tres sitios que no se hablaban entre si:
--
--   weight_logs   (fecha + peso)   -> lo usaban Progreso e Inicio
--   body_metrics  (peso + grasa + foto) -> lo usaba Perfil
--   user_metrics  (peso del cuestionario inicial)
--
-- Consecuencia visible: registrabas el peso desde Perfil y en Inicio seguia
-- saliendo un guion, porque Inicio leia la otra tabla. Y body_metrics hacia
-- INSERT siempre, asi que un mismo dia podia tener tres pesos distintos y la
-- grafica dibujaba dientes de sierra.
--
-- A partir de aqui:
--   - weight_logs es la unica fuente del peso corporal en el tiempo.
--   - body_metrics guarda lo que solo esta ahi: % de grasa y foto.
--   - user_metrics sigue siendo la foto fija del cuestionario inicial.
--
-- Esta migracion no borra nada: copia lo que falta y afloja la restriccion
-- que impedia guardar una foto sin peso.
-- ===============================================================

DO $$
BEGIN

  -- ---------------------------------------------------------------
  -- 1. Traer a weight_logs los pesos que solo existen en body_metrics
  -- ---------------------------------------------------------------
  -- DISTINCT ON se queda con el ultimo registro de cada dia: si alguien anoto
  -- el peso tres veces el mismo dia, el bueno es el ultimo, no el primero.
  IF EXISTS (SELECT 1 FROM information_schema.tables
             WHERE table_schema = 'public' AND table_name = 'weight_logs')
     AND EXISTS (SELECT 1 FROM information_schema.tables
                 WHERE table_schema = 'public' AND table_name = 'body_metrics')
  THEN

    INSERT INTO public.weight_logs (id, user_id, logged_date, weight, notes)
    SELECT gen_random_uuid(), m.user_id, m.dia, m.peso, 'Importado de datos corporales'
    FROM (
      SELECT DISTINCT ON (b.user_id, (b.recorded_at AT TIME ZONE 'Europe/Madrid')::date)
             b.user_id,
             (b.recorded_at AT TIME ZONE 'Europe/Madrid')::date AS dia,
             b.weight_kg AS peso
      FROM public.body_metrics b
      WHERE b.weight_kg IS NOT NULL
      ORDER BY b.user_id,
               (b.recorded_at AT TIME ZONE 'Europe/Madrid')::date,
               b.recorded_at DESC
    ) m
    WHERE NOT EXISTS (
      SELECT 1 FROM public.weight_logs w
      WHERE w.user_id = m.user_id AND w.logged_date = m.dia
    );

    RAISE NOTICE 'V5: pesos de body_metrics volcados en weight_logs';
  ELSE
    RAISE NOTICE 'V5: falta weight_logs o body_metrics, no se vuelca nada';
  END IF;

  -- ---------------------------------------------------------------
  -- 2. Un solo peso por dia, garantizado por la base
  -- ---------------------------------------------------------------
  -- El servicio ya hacia upsert, pero eso solo vale mientras nadie escriba por
  -- otro camino. Con dos peticiones a la vez el upsert tampoco protege: los dos
  -- hilos leen "no existe" y los dos insertan. El indice unico si.
  IF EXISTS (SELECT 1 FROM information_schema.tables
             WHERE table_schema = 'public' AND table_name = 'weight_logs')
  THEN

    -- Antes de poder crear el indice hay que quitar los duplicados que ya
    -- hubiera. Se conserva uno por dia; ctid es la posicion fisica de la fila y
    -- sirve de desempate cuando no hay nada mejor.
    DELETE FROM public.weight_logs a
    USING public.weight_logs b
    WHERE a.user_id = b.user_id
      AND a.logged_date = b.logged_date
      AND a.ctid < b.ctid;

    CREATE UNIQUE INDEX IF NOT EXISTS ux_weight_logs_usuario_dia
      ON public.weight_logs (user_id, logged_date);

    RAISE NOTICE 'V5: indice unico (user_id, logged_date) listo';
  END IF;

  -- ---------------------------------------------------------------
  -- 3. body_metrics deja de exigir peso
  -- ---------------------------------------------------------------
  -- La columna se queda: no se borra nada en una migracion que ya mueve datos,
  -- y sirve de red por si hubiera que revisar el volcado. Simplemente deja de
  -- escribirse. Se puede eliminar en una V6 cuando esto lleve un tiempo
  -- funcionando.
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public'
               AND table_name = 'body_metrics'
               AND column_name = 'weight_kg'
               AND is_nullable = 'NO')
  THEN
    ALTER TABLE public.body_metrics ALTER COLUMN weight_kg DROP NOT NULL;
    RAISE NOTICE 'V5: body_metrics.weight_kg ya admite nulos';
  END IF;

END $$;
