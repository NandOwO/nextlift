package com.nexlift.api.controllers;

import com.nexlift.api.dtos.OnboardingRequest;
import com.nexlift.api.models.User;
import com.nexlift.api.services.RoutineGeneratorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/onboarding")
@RequiredArgsConstructor
public class OnboardingController {

    private final RoutineGeneratorService routineGeneratorService;

    @PostMapping
    public ResponseEntity<Void> completeOnboarding(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody OnboardingRequest request) {

        routineGeneratorService.completeOnboarding(user, request);
        return ResponseEntity.ok().build();
    }
}
