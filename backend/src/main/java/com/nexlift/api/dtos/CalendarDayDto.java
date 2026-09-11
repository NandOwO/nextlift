package com.nexlift.api.dtos;
import lombok.Data;
@Data
public class CalendarDayDto {
    private String date;
    private String name;
    private String tag; // push, pull, legs, other
    private int durationMinutes;
    private double totalVolumeKg;
}
