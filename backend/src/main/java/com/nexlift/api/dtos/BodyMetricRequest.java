package com.nexlift.api.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BodyMetricRequest {

    /*
     * Ya no es obligatorio: una entrada puede ser solo una foto o solo el
     * porcentaje de grasa. Cuando viene, se guarda en weight_logs, que es
     * donde vive el peso desde V5.
     */
    @Positive(message = "El peso debe ser mayor a 0")
    private Double weightKg;

    @Positive(message = "El porcentaje de grasa debe ser positivo")
    private Double bodyFatPercentage;

    private String photoUrl;

    /**
     * Dia al que corresponde el registro.
     * <p>
     * La hoja de datos corporales tiene un selector de fecha desde siempre y
     * este campo no existia, asi que lo que eligieras se descartaba y todo se
     * guardaba como "ahora". Si no viene, se asume hoy.
     */
    private java.time.LocalDate recordedAt;
}
