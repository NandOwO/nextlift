package com.nexlift.api.dtos;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProfileDto {
    private String fullName;
    private Boolean onboardingCompleted;
    private String unitPreference;
    private Integer daysPerWeek;
    private String trainingGoal;
    private String routineType;
}
