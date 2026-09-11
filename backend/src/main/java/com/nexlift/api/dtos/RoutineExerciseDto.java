package com.nexlift.api.dtos;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoutineExerciseDto {

    private UUID id;

    @NotNull(message = "Falta el ejercicio")
    private ExerciseDto exercise;

    private Integer exerciseOrder;

    @NotNull(message = "Faltan las series objetivo")
    @Min(value = 1, message = "Al menos 1 serie")
    @Max(value = 20, message = "Demasiadas series para un ejercicio")
    private Integer targetSets;

    @NotNull(message = "Faltan las repeticiones objetivo")
    @Pattern(regexp = "\\d{1,3}(-\\d{1,3})?", message = "Usa un formato como 8 o 8-12")
    private String targetReps;

    @Min(value = 0, message = "El descanso no puede ser negativo")
    @Max(value = 900, message = "El descanso máximo es de 15 minutos")
    private Integer restSeconds;

    /** Ejercicios con el mismo valor forman una superserie. */
    private UUID supersetGroupId;
}
