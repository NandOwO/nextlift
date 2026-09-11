package com.nexlift.api.dtos;

/**
 * Volumen acumulado por grupo muscular, para el mapa de calor.
 *
 * @param muscle    grupo normalizado ("pecho", "espalda", "cuadriceps"…)
 * @param volumeKg  kilos totales movidos
 * @param sets      series efectivas (sin calentamiento)
 * @param intensity 0-1 relativo al grupo más trabajado, que es lo que pinta el mapa
 */
public record MuscleVolumeDto(
        String muscle,
        Double volumeKg,
        Integer sets,
        Double intensity
) {}
