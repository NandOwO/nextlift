package com.nexlift.api.dtos;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Sin @Builder a proposito. Con el builder de Lombok, MapStruct interpretaba el
 * metodo {@code setLogs(...)} como un setter de una propiedad llamada "logs", y
 * hacian falta anotaciones @Mapping que solo funcionaban por coincidencia de
 * nombres. Con setters normales los nombres encajan solos.
 */
@Data
@NoArgsConstructor
public class WorkoutSessionDto {

    private UUID id;
    private RoutineDayDto routineDay;
    private Instant startTime;
    private Instant endTime;

    /**
     * El campo se llama {@code completed} porque Lombok genera {@code isCompleted()}
     * para un boolean, y Jackson deducia de ahi el nombre "completed" mientras el
     * cliente leia "isCompleted" y recibia undefined. El @JsonProperty fija el
     * nombre del JSON de forma explicita.
     */
    @JsonProperty("isCompleted")
    private boolean completed;

    private List<SetLogDto> setLogs;

    /**
     * Sustituciones hechas en esta sesion. El cliente las aplica sobre
     * routineDay.exercises al montar la pantalla; la rutina sigue intacta.
     */
    private List<ExerciseSwapDto> exerciseSwaps;
}
