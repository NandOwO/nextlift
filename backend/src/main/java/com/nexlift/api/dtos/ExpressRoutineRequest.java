package com.nexlift.api.dtos;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ExpressRoutineRequest {

    @NotBlank(message = "Indica la zona a entrenar")
    @Size(max = 60, message = "El nombre de la zona es demasiado largo")
    private String zone;

    @Min(value = 5, message = "La sesión mínima es de 5 minutos")
    @Max(value = 240, message = "La sesión máxima es de 4 horas")
    private int durationMinutes;
}
