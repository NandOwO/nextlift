package com.nexlift.api.dtos;

import com.fasterxml.jackson.annotation.JsonProperty;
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
public class RoutineDto {

    private UUID id;
    private String name;

    @NotBlank(message = "La rutina necesita un nombre")
    @Size(max = 120, message = "El nombre es demasiado largo")
    private String title;

    @Size(max = 500, message = "La descripción es demasiado larga")
    private String description;

    /**
     * Solo de salida. El servicio los ignora al crear y al actualizar: el token de
     * compartir lo genera el servidor, no lo elige el cliente.
     */
    private UUID shareToken;
    private String shareDescription;

    /** Mismo caso que isCompleted: el nombre del JSON se fija a mano. */
    @JsonProperty("isActive")
    private boolean active;

    @Valid
    @Size(max = 7, message = "Una rutina no puede tener más de 7 días")
    private List<RoutineDayDto> days;
}
