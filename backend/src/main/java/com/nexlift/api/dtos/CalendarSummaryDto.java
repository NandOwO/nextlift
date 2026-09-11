package com.nexlift.api.dtos;
import lombok.Data;
import java.util.List;
@Data
public class CalendarSummaryDto {
    private int currentStreak;
    private int daysTrainedThisMonth;
    private List<CalendarDayDto> days;
}
