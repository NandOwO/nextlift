package com.nexlift.api.models;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "set_logs")
public class SetLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workout_session_id", nullable = false)
    private WorkoutSession workoutSession;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercise_id", nullable = false)
    private Exercise exercise;

    @Column(nullable = false)
    private Integer setNumber;

    @Column(nullable = false)
    private Double weightKg;

    @Column(nullable = false)
    private Integer reps;

    private Integer rpe; // Rate of Perceived Exertion (1-10)

    @Column(nullable = false)
    private boolean isWarmup = false;

    @CreationTimestamp
    @Column(updatable = false)
    private Instant loggedAt;

    /**
     * Identificador generado por el cliente antes de enviar. Permite reenviar
     * una serie encolada sin conexion sin duplicarla: si ya existe, el servidor
     * devuelve la que hay.
     */
    @Column(name = "client_id", unique = true)
    private UUID clientId;
}
