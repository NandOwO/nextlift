package com.nexlift.api.models;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "routine_exercises")
public class RoutineExercise {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "routine_day_id", nullable = false)
    private RoutineDay routineDay;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercise_id", nullable = false)
    private Exercise exercise;

    @Column(nullable = false)
    private Integer exerciseOrder;

    @Column(nullable = false)
    private Integer targetSets;

    @Column(nullable = false)
    private String targetReps; // e.g., "8-12"
    
    private Integer restSeconds;

    /**
     * Ejercicios con el mismo valor se ejecutan como superserie. La columna ya
     * existia en la base; sin mapear, el editor perdia los supersets al guardar.
     */
    @Column(name = "superset_group_id")
    private UUID supersetGroupId;
}
