package com.nexlift.api.controllers;

import com.nexlift.api.dtos.WeightLogDto;
import com.nexlift.api.dtos.WeightLogRequest;
import com.nexlift.api.models.User;
import com.nexlift.api.services.WeightLogService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/workouts/history/weight")
@RequiredArgsConstructor
public class WeightLogController {

    private final WeightLogService weightLogService;

    @GetMapping
    public ResponseEntity<List<WeightLogDto>> getWeightHistory(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(weightLogService.getWeightHistory(user));
    }

    @PostMapping
    public ResponseEntity<WeightLogDto> logWeight(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody WeightLogRequest request
    ) {
        return ResponseEntity.ok(weightLogService.logWeight(user, request));
    }
}
