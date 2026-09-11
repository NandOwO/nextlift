package com.nexlift.api.dtos;

import java.util.List;
import java.util.UUID;

/** Progresión completa de un ejercicio, con su mejor marca destacada. */
public record ExerciseHistoryDto(
        UUID exerciseId,
        String exerciseName,
        PersonalRecordDto record,
        List<ExerciseHistoryPointDto> points
) {}
