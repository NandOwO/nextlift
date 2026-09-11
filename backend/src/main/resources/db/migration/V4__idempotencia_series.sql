-- ===============================================================
-- V4 - IDEMPOTENCIA AL REGISTRAR SERIES
-- ===============================================================
-- El modo sin conexion guarda las series en el movil y las reenvia al recuperar
-- señal. Sin una clave que identifique cada intento, un reenvio tras un corte a
-- mitad de sincronizacion crearia duplicados: el usuario veria dos veces la
-- misma serie y su volumen saldria inflado.
--
-- El cliente genera un UUID por serie ANTES de enviarla y lo repite en cada
-- reintento. El servidor, si ya lo tiene, devuelve la fila existente en vez de
-- insertar otra.
--
-- La columna es opcional y el indice es parcial: las series que ya existen no
-- tienen client_id y no deben chocar entre si por ser todas NULL.
-- ===============================================================

ALTER TABLE public.set_logs
    ADD COLUMN IF NOT EXISTS client_id uuid;

CREATE UNIQUE INDEX IF NOT EXISTS uk_set_logs_client_id
    ON public.set_logs (client_id)
    WHERE client_id IS NOT NULL;
