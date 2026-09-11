package com.nexlift.api.dtos;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

/** Se usa como peticion (registrar serie) y como respuesta (historial). */
@Data
@NoArgsConstructor
public class SetLogDto {

    private UUID id;

    /**
     * Lo genera el cliente antes de enviar. Si la serie se registró sin conexión
     * y se reenvía, este id evita que se duplique.
     */
    private UUID clientId;

    @NotNull(message = "Falta el ejercicio de la serie")
    private UUID exerciseId;

    /** Solo de salida. Evita que el historial tenga que resolver ids contra el catálogo. */
    private String exerciseName;

    @NotNull(message = "Falta el número de serie")
    @Min(value = 1, message = "El número de serie empieza en 1")
    @Max(value = 50, message = "Demasiadas series para un mismo ejercicio")
    private Integer setNumber;

    @NotNull(message = "Falta el peso")
    @PositiveOrZero(message = "El peso no puede ser negativo")
    @Max(value = 1000, message = "Ese peso no parece real")
    private Double weightKg;

    @NotNull(message = "Faltan las repeticiones")
    @Min(value = 0, message = "Las repeticiones no pueden ser negativas")
    @Max(value = 500, message = "Esas repeticiones no parecen reales")
    private Integer reps;

    @Min(value = 1, message = "El RPE va de 1 a 10")
    @Max(value = 10, message = "El RPE va de 1 a 10")
    private Integer rpe;

    /** Igual que en WorkoutSessionDto: el nombre del JSON se fija a mano. */
    @JsonProperty("isWarmup")
    private boolean warmup;

    private Instant loggedAt;

    /**
     * Solo de salida: true si esta serie acaba de batir la mejor marca del
     * ejercicio. Se envía en la respuesta del registro para poder celebrarlo en
     * el momento; un récord contado en el resumen final ya no es una noticia.
     */
    private boolean personalRecord;
}
