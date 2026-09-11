package com.nexlift.api.dtos;

import java.time.LocalDate;

/** Un punto de la curva de progresión: lo mejor de una sesión en un ejercicio. */
public record ExerciseHistoryPointDto(
        LocalDate date,
        Double estimated1rm,
        Double topWeightKg,
        Double volumeKg,
        Integer sets
) {}
