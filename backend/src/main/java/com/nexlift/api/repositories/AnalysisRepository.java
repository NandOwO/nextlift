package com.nexlift.api.repositories;

import com.nexlift.api.models.SetLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Consultas de análisis sobre el histórico de series.
 * <p>
 * Todas son nativas y devuelven {@code Object[]}: usan cosas que JPQL no tiene
 * ({@code DISTINCT ON}, {@code date_trunc}, expansión de JSON) y el mapeo
 * explícito en el servicio evita depender de cómo Spring resuelve los alias de
 * una proyección por interfaz, que es frágil.
 * <p>
 * Las fechas se devuelven ya formateadas con {@code to_char} para que no dependa
 * del tipo que el driver decida entregar.
 */
@Repository
public interface AnalysisRepository extends JpaRepository<SetLog, UUID> {

    /**
     * Mejor marca de cada ejercicio: la serie con mayor 1RM estimado (Epley).
     * En caso de empate gana la más antigua, que es cuando se consiguió de verdad.
     */
    @Query(value = """
            SELECT DISTINCT ON (sl.exercise_id)
                   sl.exercise_id,
                   COALESCE(NULLIF(e.name_es, ''), e.name)          AS nombre,
                   sl.weight_kg,
                   sl.reps,
                   ROUND((sl.weight_kg * (1 + sl.reps / 30.0))::numeric, 1) AS e1rm,
                   to_char(sl.logged_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')   AS fecha
            FROM set_logs sl
            JOIN workout_sessions ws ON ws.id = sl.workout_session_id
            JOIN exercises e         ON e.id  = sl.exercise_id
            WHERE ws.user_id = :userId
              AND sl.is_warmup = false
              AND sl.reps > 0
              AND sl.weight_kg > 0
            ORDER BY sl.exercise_id,
                     (sl.weight_kg * (1 + sl.reps / 30.0)) DESC,
                     sl.logged_at ASC
            """, nativeQuery = true)
    List<Object[]> mejoresMarcas(@Param("userId") UUID userId);

    /**
     * ¿Es esta serie mejor que todo lo anterior en ese ejercicio?
     * Devuelve el 1RM estimado que había que batir, o nada si es la primera vez.
     */
    @Query(value = """
            SELECT MAX(sl.weight_kg * (1 + sl.reps / 30.0))
            FROM set_logs sl
            JOIN workout_sessions ws ON ws.id = sl.workout_session_id
            WHERE ws.user_id = :userId
              AND sl.exercise_id = :exerciseId
              AND sl.is_warmup = false
              AND sl.id <> :excluirSetId
            """, nativeQuery = true)
    Double mejorMarcaPrevia(@Param("userId") UUID userId,
                            @Param("exerciseId") UUID exerciseId,
                            @Param("excluirSetId") UUID excluirSetId);

    /** Progresión de un ejercicio: lo mejor de cada sesión, en orden cronológico. */
    @Query(value = """
            SELECT to_char(ws.start_time AT TIME ZONE 'UTC', 'YYYY-MM-DD')  AS fecha,
                   ROUND(MAX(sl.weight_kg * (1 + sl.reps / 30.0))::numeric, 1) AS e1rm,
                   MAX(sl.weight_kg)                                        AS peso_max,
                   SUM(sl.weight_kg * sl.reps)                              AS volumen,
                   COUNT(*)                                                 AS series
            FROM set_logs sl
            JOIN workout_sessions ws ON ws.id = sl.workout_session_id
            WHERE ws.user_id = :userId
              AND sl.exercise_id = :exerciseId
              AND sl.is_warmup = false
            GROUP BY ws.id, ws.start_time
            ORDER BY ws.start_time ASC
            """, nativeQuery = true)
    List<Object[]> progresionDeEjercicio(@Param("userId") UUID userId,
                                         @Param("exerciseId") UUID exerciseId);

    /**
     * Volumen por semana. La semana empieza en lunes, que es lo que espera
     * {@code date_trunc('week', ...)} en PostgreSQL.
     */
    @Query(value = """
            SELECT to_char(date_trunc('week', ws.start_time AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS semana,
                   COALESCE(SUM(sl.weight_kg * sl.reps), 0)  AS volumen,
                   COUNT(DISTINCT ws.id)                     AS sesiones
            FROM workout_sessions ws
            LEFT JOIN set_logs sl ON sl.workout_session_id = ws.id AND sl.is_warmup = false
            WHERE ws.user_id = :userId
              AND ws.is_completed = true
              AND ws.start_time >= :desde
            GROUP BY 1
            ORDER BY 1 ASC
            """, nativeQuery = true)
    List<Object[]> volumenPorSemana(@Param("userId") UUID userId, @Param("desde") Instant desde);

    /**
     * Volumen por músculo, contando el objetivo principal al 100 % y cada
     * secundario a la mitad. Es la convención habitual: un press de banca
     * entrena pecho, pero también hombro y tríceps aunque menos.
     * <p>
     * {@code jsonb_array_elements_text} expande la lista de secundarios en filas.
     */
    @Query(value = """
            SELECT musculo, SUM(volumen) AS volumen, SUM(series) AS series
            FROM (
                SELECT e.target AS musculo,
                       SUM(sl.weight_kg * sl.reps) AS volumen,
                       COUNT(*)                    AS series
                FROM set_logs sl
                JOIN workout_sessions ws ON ws.id = sl.workout_session_id
                JOIN exercises e         ON e.id  = sl.exercise_id
                WHERE ws.user_id = :userId
                  AND sl.is_warmup = false
                  AND ws.start_time >= :desde
                  AND e.target IS NOT NULL
                GROUP BY e.target

                UNION ALL

                SELECT sec.valor AS musculo,
                       SUM(sl.weight_kg * sl.reps) * 0.5 AS volumen,
                       0                                 AS series
                FROM set_logs sl
                JOIN workout_sessions ws ON ws.id = sl.workout_session_id
                JOIN exercises e         ON e.id  = sl.exercise_id
                CROSS JOIN LATERAL jsonb_array_elements_text(
                        COALESCE(e.secondary_muscles, '[]'::jsonb)) AS sec(valor)
                WHERE ws.user_id = :userId
                  AND sl.is_warmup = false
                  AND ws.start_time >= :desde
                GROUP BY sec.valor
            ) AS combinado
            GROUP BY musculo
            ORDER BY volumen DESC
            """, nativeQuery = true)
    List<Object[]> volumenPorMusculo(@Param("userId") UUID userId, @Param("desde") Instant desde);

    /**
     * Mejor marca de cada sesión y ejercicio, de la más reciente hacia atrás.
     * El servicio recorre esta lista para detectar estancamientos.
     */
    @Query(value = """
            SELECT sl.exercise_id,
                   COALESCE(NULLIF(e.name_es, ''), e.name) AS nombre,
                   ws.start_time,
                   MAX(sl.weight_kg * (1 + sl.reps / 30.0)) AS e1rm
            FROM set_logs sl
            JOIN workout_sessions ws ON ws.id = sl.workout_session_id
            JOIN exercises e         ON e.id  = sl.exercise_id
            WHERE ws.user_id = :userId
              AND sl.is_warmup = false
              AND sl.weight_kg > 0
            GROUP BY sl.exercise_id, e.name_es, e.name, ws.id, ws.start_time
            ORDER BY sl.exercise_id, ws.start_time DESC
            """, nativeQuery = true)
    List<Object[]> marcasPorSesion(@Param("userId") UUID userId);
}
