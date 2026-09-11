package com.nexlift.api.dtos;

import java.time.LocalDate;

/** Volumen de una semana. {@code weekStart} es siempre lunes. */
public record WeeklyVolumeDto(
        LocalDate weekStart,
        Double volumeKg,
        Integer sessions
) {}
