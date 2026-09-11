package com.nexlift.api.dtos;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

/**
 * Sustitucion aplicada en una sesion. El cliente pinta {@code replacement} en el
 * hueco que ocupaba {@code originalExerciseId}, sin que la rutina haya cambiado.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExerciseSwapDto {
    private UUID originalExerciseId;
    private ExerciseDto replacement;
}
