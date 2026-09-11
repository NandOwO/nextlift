package com.nexlift.api.models;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "workout_sessions")
public class WorkoutSession {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "routine_day_id", nullable = false)
    private RoutineDay routineDay;

    // Instant y no LocalDateTime: un LocalDateTime no lleva zona, asi que el
    // cliente no podia saber a que momento real correspondia y el cronometro
    // del entrenamiento tenia que adivinarlo.
    @CreationTimestamp
    @Column(updatable = false)
    private Instant startTime;

    private Instant endTime;

    @Column(nullable = false)
    private boolean isCompleted = false;

    @OneToMany(mappedBy = "workoutSession", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("loggedAt ASC")
    @Builder.Default
    private List<SetLog> setLogs = new ArrayList<>();

    /** Ejercicios sustituidos durante esta sesion. No afectan a la rutina. */
    @OneToMany(mappedBy = "workoutSession", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<SessionExerciseSwap> exerciseSwaps = new ArrayList<>();
}
