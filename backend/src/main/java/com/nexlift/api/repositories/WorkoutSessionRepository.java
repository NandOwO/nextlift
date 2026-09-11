package com.nexlift.api.repositories;

import com.nexlift.api.dtos.CalendarRow;
import com.nexlift.api.models.WorkoutSession;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WorkoutSessionRepository extends JpaRepository<WorkoutSession, UUID> {

    List<WorkoutSession> findByUserIdOrderByStartTimeDesc(UUID userId);

    /** Variante paginada: el historial crece sin limite y la pantalla solo muestra los ultimos. */
    List<WorkoutSession> findByUserIdOrderByStartTimeDesc(UUID userId, Pageable pageable);

    Optional<WorkoutSession> findByUserIdAndIsCompletedFalse(UUID userId);

    /** Sesiones completadas de un dia concreto, filtradas en SQL y no en memoria. */
    List<WorkoutSession> findByUserIdAndIsCompletedTrueAndStartTimeBetweenOrderByStartTimeDesc(
            UUID userId, Instant desde, Instant hasta);

    /**
     * Resumen del calendario de un mes en UNA consulta.
     * <p>
     * Antes se cargaba el historial entero y se recorria {@code getSetLogs()} de
     * cada sesion, lo que disparaba una consulta por sesion. Aqui el volumen lo
     * suma PostgreSQL y solo viajan las cuatro columnas que pinta la pantalla.
     */
    @Query("""
            SELECT new com.nexlift.api.dtos.CalendarRow(
                       ws.startTime,
                       ws.endTime,
                       rd.name,
                       COALESCE(SUM(sl.weightKg * sl.reps), 0.0))
            FROM WorkoutSession ws
            LEFT JOIN ws.routineDay rd
            LEFT JOIN ws.setLogs sl
            WHERE ws.user.id = :userId
              AND ws.isCompleted = true
              AND ws.startTime >= :desde
              AND ws.startTime < :hasta
            GROUP BY ws.id, ws.startTime, ws.endTime, rd.name
            ORDER BY ws.startTime
            """)
    List<CalendarRow> findCalendarRows(@Param("userId") UUID userId,
                                       @Param("desde") Instant desde,
                                       @Param("hasta") Instant hasta);

    /**
     * Fechas de los entrenamientos completados, de la mas reciente a la mas antigua.
     * Es lo unico que hace falta para calcular la racha, y se resuelve con el
     * indice (user_id, start_time DESC) sin tocar ninguna otra tabla.
     * <p>
     * Se devuelven marcas de tiempo y no fechas ya agrupadas: un CAST a date en
     * HQL puede materializarse como java.sql.Date segun el dialecto, y agrupar
     * por dia en Java es trivial y no depende de eso.
     */
    @Query("""
            SELECT ws.startTime
            FROM WorkoutSession ws
            WHERE ws.user.id = :userId AND ws.isCompleted = true
            ORDER BY ws.startTime DESC
            """)
    List<Instant> findFechasEntrenamiento(@Param("userId") UUID userId, Pageable pageable);
}
