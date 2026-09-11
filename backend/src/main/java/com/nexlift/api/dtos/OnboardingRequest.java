package com.nexlift.api.dtos;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * Estos valores alimentan el generador de rutinas y el calculo de volumen, asi
 * que un dato absurdo (edad negativa, 14 dias por semana) no solo es basura en
 * la base: produce una rutina imposible de seguir.
 */
@Data
public class OnboardingRequest {

    @JsonProperty("weight_kg")
    @NotNull(message = "El peso es obligatorio")
    @DecimalMin(value = "20.0", message = "Ese peso no parece real")
    @DecimalMax(value = "400.0", message = "Ese peso no parece real")
    private Double weightKg;

    @JsonProperty("height_cm")
    @NotNull(message = "La altura es obligatoria")
    @DecimalMin(value = "80.0", message = "Esa altura no parece real")
    @DecimalMax(value = "260.0", message = "Esa altura no parece real")
    private Double heightCm;

    @JsonProperty("age")
    @NotNull(message = "La edad es obligatoria")
    @Min(value = 13, message = "Debes tener al menos 13 años")
    @Max(value = 100, message = "Esa edad no parece real")
    private Integer age;

    @JsonProperty("sex")
    @NotBlank(message = "Indica tu sexo")
    private String sex;

    @JsonProperty("activity_level")
    @NotBlank(message = "Indica tu nivel de actividad")
    private String activityLevel;

    @JsonProperty("training_goal")
    @NotBlank(message = "Indica tu objetivo")
    private String trainingGoal;

    @JsonProperty("routine_type")
    private String routineType;

    @JsonProperty("training_experience")
    @NotBlank(message = "Indica tu experiencia entrenando")
    private String trainingExperience;

    /**
     * "kg" o "lb". Se pregunta antes que el peso y la altura: sin esto, quien
     * midiera en libras escribia 165 y se guardaba como 165 kilos.
     */
    @JsonProperty("unit_preference")
    @jakarta.validation.constraints.Pattern(regexp = "kg|lb", message = "Sistema de unidades no valido")
    private String unitPreference;

    @JsonProperty("days_per_week")
    @NotNull(message = "Indica cuántos días por semana entrenas")
    @Min(value = 1, message = "Al menos 1 día por semana")
    @Max(value = 7, message = "Como mucho 7 días por semana")
    private Integer daysPerWeek;
}
