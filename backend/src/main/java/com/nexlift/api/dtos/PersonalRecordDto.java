package com.nexlift.api.dtos;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Mejor marca del usuario en un ejercicio.
 * <p>
 * El 1RM estimado usa la fórmula de Epley: {@code peso × (1 + reps / 30)}. Es una
 * estimación, no una medición: sirve para comparar sesiones entre sí, no para
 * decidir a ciegas cuánto cargar.
 */
public record PersonalRecordDto(
        UUID exerciseId,
        String exerciseName,
        Double weightKg,
        Integer reps,
        Double estimated1rm,
        LocalDate achievedOn
) {}
