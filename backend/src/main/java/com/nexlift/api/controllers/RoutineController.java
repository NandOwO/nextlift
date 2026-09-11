package com.nexlift.api.controllers;

import com.nexlift.api.dtos.ExerciseSuggestionDto;
import com.nexlift.api.dtos.ExpressRoutineRequest;
import com.nexlift.api.dtos.RoutineDto;
import com.nexlift.api.models.User;
import com.nexlift.api.services.ExerciseRecommenderService;
import com.nexlift.api.services.RoutineGeneratorService;
import com.nexlift.api.services.RoutineService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/routines")
@RequiredArgsConstructor
public class RoutineController {

    private final RoutineService routineService;
    private final RoutineGeneratorService routineGeneratorService;
    private final ExerciseRecommenderService exerciseRecommenderService;

    @GetMapping
    public ResponseEntity<List<RoutineDto>> getUserRoutines(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(routineService.getUserRoutines(user));
    }

    @GetMapping("/{id}")
    public ResponseEntity<RoutineDto> getRoutineById(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(routineService.getRoutineById(user, id));
    }

    @PostMapping
    public ResponseEntity<RoutineDto> createRoutine(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody RoutineDto routineDto
    ) {
        return ResponseEntity.ok(routineService.createRoutine(user, routineDto));
    }

    @PostMapping("/generate")
    public ResponseEntity<RoutineDto> generateRoutine(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(routineGeneratorService.generateRoutineFromMetrics(user));
    }

    /**
     * Que le falta a un dia concreto de la rutina.
     * <p>
     * Es de lectura: no toca la rutina. Quien decide si acepta una sugerencia es
     * la persona, desde el editor.
     */
    @GetMapping("/{routineId}/days/{dayId}/suggestions")
    public ResponseEntity<List<ExerciseSuggestionDto>> suggestExercises(
            @AuthenticationPrincipal User user,
            @PathVariable UUID routineId,
            @PathVariable UUID dayId
    ) {
        return ResponseEntity.ok(exerciseRecommenderService.recomendar(user, routineId, dayId));
    }

    @PostMapping("/express")
    public ResponseEntity<Map<String, String>> generateExpressRoutine(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ExpressRoutineRequest request
    ) {
        UUID dayId = routineService.createExpressRoutine(user, request.getZone(), request.getDurationMinutes());
        return ResponseEntity.ok(Map.of("routineDayId", dayId.toString()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<RoutineDto> updateRoutine(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id,
            @Valid @RequestBody RoutineDto routineDto
    ) {
        return ResponseEntity.ok(routineService.updateRoutine(user, id, routineDto));
    }

    /**
     * Pasa una rutina guardada a ser la activa.
     * <p>
     * Va por su propio endpoint y no como un campo del PUT: editar el contenido
     * de una rutina y elegir cual sigues son dos decisiones distintas.
     */
    @PostMapping("/{id}/activate")
    public ResponseEntity<RoutineDto> activateRoutine(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(routineService.activarRutina(user, id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRoutine(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id
    ) {
        routineService.deleteRoutine(user, id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/share")
    public ResponseEntity<Map<String, String>> shareRoutine(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id,
            @RequestBody(required = false) Map<String, String> body
    ) {
        String description = body != null ? body.get("description") : null;
        UUID token = routineService.shareRoutine(user, id, description);
        return ResponseEntity.ok(Map.of("shareToken", token.toString()));
    }

    @PostMapping("/{id}/unshare")
    public ResponseEntity<Void> unshareRoutine(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id
    ) {
        routineService.unshareRoutine(user, id);
        return ResponseEntity.noContent().build();
    }

    /** Endpoint publico: se accede con el token de compartir, sin sesion. */
    @GetMapping("/shared/{token}")
    public ResponseEntity<RoutineDto> getSharedRoutine(@PathVariable UUID token) {
        return ResponseEntity.ok(routineService.getSharedRoutine(token));
    }

    @PostMapping("/import/{token}")
    public ResponseEntity<RoutineDto> importRoutine(
            @AuthenticationPrincipal User user,
            @PathVariable UUID token
    ) {
        return ResponseEntity.ok(routineService.importRoutine(user, token));
    }
}
