package com.nexlift.api.dtos;

import java.util.UUID;

/**
 * Ejercicio estancado: varias sesiones seguidas sin mejorar la marca.
 *
 * @param sessionsStuck sesiones consecutivas sin progresar
 * @param best1rm       mejor marca alcanzada
 * @param current1rm    marca de la última sesión
 * @param suggestion    qué hacer al respecto, en lenguaje llano
 */
public record PlateauDto(
        UUID exerciseId,
        String exerciseName,
        Integer sessionsStuck,
        Double best1rm,
        Double current1rm,
        String suggestion
) {}
