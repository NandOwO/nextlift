package com.nexlift.api.dtos;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BodyMetricDto {
    private UUID id;
    private Double weightKg;
    private Double bodyFatPercentage;
    private String photoUrl;
    private Instant recordedAt;
}
