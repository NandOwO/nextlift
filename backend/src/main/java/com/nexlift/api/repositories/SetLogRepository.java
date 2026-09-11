package com.nexlift.api.repositories;

import com.nexlift.api.models.SetLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.Optional;
import java.util.List;
import java.util.UUID;

@Repository
public interface SetLogRepository extends JpaRepository<SetLog, UUID> {

    /** Para no duplicar una serie reenviada desde la cola sin conexión. */
    Optional<SetLog> findByClientId(UUID clientId);

    /**
     * Ultima serie registrada por el usuario para CADA uno de los ejercicios dados,
     * en una sola consulta.
     * <p>
     * Antes esto era un bucle con una consulta por ejercicio: un dia de 6 ejercicios
     * eran 6 viajes a Supabase encadenados, justo al pulsar "empezar entrenamiento".
     * {@code DISTINCT ON} es especifico de PostgreSQL y resuelve exactamente esto:
     * ordena por ejercicio y fecha, y se queda con la primera fila de cada grupo.
     * <p>
     * Importante: el llamante debe garantizar que {@code exerciseIds} no viene vacio,
     * porque un {@code IN ()} nativo es un error de sintaxis en SQL.
     */
    @Query(value = """
            SELECT DISTINCT ON (sl.exercise_id) sl.*
            FROM set_logs sl
            JOIN workout_sessions ws ON ws.id = sl.workout_session_id
            WHERE ws.user_id = :userId
              AND sl.exercise_id IN (:exerciseIds)
            ORDER BY sl.exercise_id, sl.logged_at DESC
            """, nativeQuery = true)
    List<SetLog> findUltimaSeriePorEjercicio(@Param("userId") UUID userId,
                                             @Param("exerciseIds") Collection<UUID> exerciseIds);
}
