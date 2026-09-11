package com.nexlift.api.controllers;

import com.nexlift.api.dtos.ExerciseHistoryDto;
import com.nexlift.api.dtos.MuscleVolumeDto;
import com.nexlift.api.dtos.PersonalRecordDto;
import com.nexlift.api.dtos.PlateauDto;
import com.nexlift.api.dtos.WeeklyVolumeDto;
import com.nexlift.api.models.User;
import com.nexlift.api.services.AnalysisService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Lecturas derivadas del histórico: récords, progresión, volumen y estancamientos.
 * Todo es de solo lectura y se calcula sobre la marcha.
 */
@RestController
@RequestMapping("/api/analysis")
@RequiredArgsConstructor
public class AnalysisController {

    private final AnalysisService analysisService;

    /** Mejor marca de cada ejercicio, de la más reciente a la más antigua. */
    @GetMapping("/records")
    public ResponseEntity<List<PersonalRecordDto>> getRecords(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(analysisService.getRecords(user));
    }

    /** Curva de progresión de un ejercicio concreto. */
    @GetMapping("/exercise/{exerciseId}")
    public ResponseEntity<ExerciseHistoryDto> getExerciseHistory(
            @AuthenticationPrincipal User user,
            @PathVariable UUID exerciseId
    ) {
        return ResponseEntity.ok(analysisService.getExerciseHistory(user, exerciseId));
    }

    /** Volumen semanal. Por defecto las últimas 12 semanas. */
    @GetMapping("/weekly-volume")
    public ResponseEntity<List<WeeklyVolumeDto>> getWeeklyVolume(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "12") int weeks
    ) {
        return ResponseEntity.ok(analysisService.getWeeklyVolume(user, Math.min(weeks, 52)));
    }

    /** Volumen por grupo muscular para el mapa de calor. Por defecto los últimos 28 días. */
    @GetMapping("/muscle-volume")
    public ResponseEntity<List<MuscleVolumeDto>> getMuscleVolume(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "28") int days
    ) {
        return ResponseEntity.ok(analysisService.getMuscleVolume(user, Math.min(days, 365)));
    }

    /** Ejercicios en los que el usuario lleva varias sesiones sin progresar. */
    @GetMapping("/plateaus")
    public ResponseEntity<List<PlateauDto>> getPlateaus(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(analysisService.getPlateaus(user));
    }
}
