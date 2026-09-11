package com.nexlift.api.controllers;

import com.nexlift.api.dtos.CalendarSummaryDto;
import com.nexlift.api.dtos.SetLogDto;
import com.nexlift.api.dtos.WorkoutSessionDto;
import com.nexlift.api.models.User;
import com.nexlift.api.services.WorkoutSessionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * El usuario llega ya resuelto por {@code @AuthenticationPrincipal}: el filtro JWT
 * lo cargo al validar el token, asi que los servicios no vuelven a buscarlo por
 * email. Eso ahorra una consulta a Supabase en cada peticion.
 */
@RestController
@RequestMapping("/api/workouts")
@RequiredArgsConstructor
public class WorkoutSessionController {

    private final WorkoutSessionService workoutSessionService;

    @PostMapping("/start/{routineDayId}")
    public ResponseEntity<WorkoutSessionDto> startSession(
            @AuthenticationPrincipal User user,
            @PathVariable UUID routineDayId
    ) {
        return ResponseEntity.ok(workoutSessionService.startSession(user, routineDayId));
    }

    @GetMapping("/active")
    public ResponseEntity<WorkoutSessionDto> getActiveSession(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(workoutSessionService.getActiveSession(user));
    }

    @PostMapping("/{sessionId}/log")
    public ResponseEntity<SetLogDto> logSet(
            @AuthenticationPrincipal User user,
            @PathVariable UUID sessionId,
            @Valid @RequestBody SetLogDto request
    ) {
        return ResponseEntity.ok(workoutSessionService.logSet(user, sessionId, request));
    }

    @PutMapping("/{sessionId}/swap-exercise/{oldExerciseId}")
    public ResponseEntity<WorkoutSessionDto> swapExercise(
            @AuthenticationPrincipal User user,
            @PathVariable UUID sessionId,
            @PathVariable UUID oldExerciseId,
            @RequestParam UUID newExerciseId
    ) {
        return ResponseEntity.ok(workoutSessionService.swapExercise(user, sessionId, oldExerciseId, newExerciseId));
    }

    @PostMapping("/{sessionId}/finish")
    public ResponseEntity<WorkoutSessionDto> finishSession(
            @AuthenticationPrincipal User user,
            @PathVariable UUID sessionId
    ) {
        return ResponseEntity.ok(workoutSessionService.finishSession(user, sessionId));
    }

    /**
     * Historial paginado. Los parametros son opcionales para no romper a los
     * clientes que ya llamaban sin ellos; el tamano por defecto cubre de sobra
     * lo que muestra la pantalla.
     */
    @GetMapping("/history")
    public ResponseEntity<List<WorkoutSessionDto>> getHistory(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return ResponseEntity.ok(workoutSessionService.getHistory(user, page, Math.min(size, 200)));
    }

    @GetMapping("/recent-sets/{routineDayId}")
    public ResponseEntity<Map<UUID, SetLogDto>> getRecentSets(
            @AuthenticationPrincipal User user,
            @PathVariable UUID routineDayId
    ) {
        return ResponseEntity.ok(workoutSessionService.getRecentSetsForRoutine(user, routineDayId));
    }

    @GetMapping("/history/calendar")
    public ResponseEntity<CalendarSummaryDto> getCalendarDates(
            @AuthenticationPrincipal User user,
            @RequestParam int month,
            @RequestParam int year
    ) {
        return ResponseEntity.ok(workoutSessionService.getCalendarDates(user, month, year));
    }

    @GetMapping("/history/date/{date}")
    public ResponseEntity<List<WorkoutSessionDto>> getSessionsByDate(
            @AuthenticationPrincipal User user,
            @PathVariable String date
    ) {
        return ResponseEntity.ok(workoutSessionService.getSessionsByDate(user, date));
    }
}
