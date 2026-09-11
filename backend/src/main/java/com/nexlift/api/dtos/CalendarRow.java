package com.nexlift.api.dtos;

import java.time.Instant;

/**
 * Fila cruda del calendario, tal y como la agrega la base de datos.
 * <p>
 * Existe para que la consulta devuelva exactamente los cinco datos que la
 * pantalla necesita en lugar de cargar entidades {@code WorkoutSession}
 * completas con todas sus series. El volumen se suma en SQL.
 */
public record CalendarRow(
        Instant startTime,
        Instant endTime,
        String routineDayName,
        Double totalVolumeKg
) {}
