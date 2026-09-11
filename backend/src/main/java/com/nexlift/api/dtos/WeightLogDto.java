package com.nexlift.api.dtos;

import lombok.Data;
import java.time.LocalDate;
import java.util.UUID;

@Data
public class WeightLogDto {
    private UUID id;
    private LocalDate loggedDate;
    private Double weight;
    private String notes;
}
