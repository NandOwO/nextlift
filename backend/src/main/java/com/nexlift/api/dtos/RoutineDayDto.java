package com.nexlift.api.dtos;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoutineDayDto {

    private UUID id;

    @NotBlank(message = "Cada día necesita un nombre")
    @Size(max = 120, message = "El nombre del día es demasiado largo")
    private String name;

    private Integer dayOrder;

    @Valid
    @Size(max = 30, message = "Demasiados ejercicios para un solo día")
    private List<RoutineExerciseDto> exercises;
}
