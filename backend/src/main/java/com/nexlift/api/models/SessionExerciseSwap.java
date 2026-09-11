package com.nexlift.api.models;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

/**
 * Sustitucion de un ejercicio dentro de UNA sesion de entrenamiento.
 * <p>
 * Antes, cambiar el press de banca por press inclinado durante un entreno
 * reescribia el {@code RoutineExercise} de la plantilla (la rutina quedaba
 * cambiada para siempre) y ademas reasignaba los {@code SetLog} ya registrados,
 * corrompiendo el historico de ese ejercicio.
 * <p>
 * Con esta tabla la plantilla no se toca: la sustitucion vive en la sesion y se
 * aplica al construir su DTO. El historico tampoco se toca, porque cada
 * {@code SetLog} ya guarda su propio {@code exercise_id}.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
    name = "session_exercise_swaps",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_swap_sesion_ejercicio",
        columnNames = {"workout_session_id", "original_exercise_id"})
)
public class SessionExerciseSwap {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workout_session_id", nullable = false)
    private WorkoutSession workoutSession;

    /** El ejercicio que estaba en la plantilla. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "original_exercise_id", nullable = false)
    private Exercise originalExercise;

    /** El que se hizo en su lugar. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "replacement_exercise_id", nullable = false)
    private Exercise replacementExercise;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;
}
