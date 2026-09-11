package com.nexlift.api.dtos;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Un ejercicio propuesto para un dia de rutina, con el motivo por el que se
 * propone y con las series/repes/descanso ya calculados.
 * <p>
 * El motivo importa tanto como el ejercicio: una lista de sugerencias sin
 * explicacion es indistinguible de una lista aleatoria, y la persona no tiene
 * forma de saber si aceptarla mejora su rutina o solo la alarga.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExerciseSuggestionDto {

    private ExerciseDto exercise;

    /** Frase corta para la tarjeta: "Este dia no tiene ningun tiron". */
    private String reason;

    /** Etiqueta del hueco que cubre: "hueco", "basico", "equilibrio". */
    private String kind;

    /** Solo en las alternativas: el ejercicio del dia al que sustituye. */
    private java.util.UUID replacesExerciseId;
    private String replacesName;

    private Integer targetSets;
    private String targetReps;
    private Integer restSeconds;
}
