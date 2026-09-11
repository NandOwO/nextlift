package com.nexlift.api.dtos;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/** Cuerpo de /auth/refresh y /auth/logout. */
@Data
public class RefreshRequest {
    @NotBlank(message = "Falta el token de refresco")
    private String refreshToken;
}
