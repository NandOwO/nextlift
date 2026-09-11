package com.nexlift.api.repositories;

import com.nexlift.api.models.Routine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RoutineRepository extends JpaRepository<Routine, UUID> {

    List<Routine> findByUserIdOrderByIsActiveDesc(UUID userId);

    /** El listado de la pantalla de rutinas: sin las sesiones express. */
    List<Routine> findByUserIdAndIsExpressFalseOrderByIsActiveDesc(UUID userId);

    /**
     * Sesiones express que se generaron y nunca se empezaron. Son basura:
     * no hay historial que las necesite. Las que si tienen sesion se quedan,
     * porque workout_sessions.routine_day_id es ON DELETE SET NULL y borrarlas
     * dejaria el historial sin el nombre del dia.
     */
    @org.springframework.data.jpa.repository.Query("""
            SELECT r FROM Routine r
            WHERE r.user.id = :userId AND r.isExpress = true
              AND NOT EXISTS (SELECT 1 FROM WorkoutSession s WHERE s.routineDay.routine = r)
            """)
    List<Routine> expressSinEmpezar(@org.springframework.data.repository.query.Param("userId") UUID userId);

    /**
     * Carga comprobando la propiedad dentro de la consulta.
     * Usar siempre esta variante cuando el id venga del cliente.
     */
    Optional<Routine> findByIdAndUserId(UUID id, UUID userId);

    Optional<Routine> findByShareToken(UUID shareToken);

    /**
     * Desactiva de golpe todas las rutinas del usuario.
     * Sustituye al bucle que hacia un save() por rutina al generar una nueva.
     */
    @org.springframework.data.jpa.repository.Modifying(clearAutomatically = true, flushAutomatically = true)
    @org.springframework.data.jpa.repository.Query(
            "UPDATE Routine r SET r.isActive = false WHERE r.user.id = :userId AND r.isActive = true")
    int desactivarRutinasDe(@org.springframework.data.repository.query.Param("userId") UUID userId);
}
