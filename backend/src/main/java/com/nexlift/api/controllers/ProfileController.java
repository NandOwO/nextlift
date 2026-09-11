package com.nexlift.api.controllers;

import com.nexlift.api.dtos.BodyMetricDto;
import com.nexlift.api.dtos.BodyMetricRequest;
import com.nexlift.api.dtos.PreferencesRequest;
import com.nexlift.api.dtos.ProfileDto;
import com.nexlift.api.models.User;
import com.nexlift.api.services.ProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping("/me")
    public ResponseEntity<ProfileDto> getMyProfile(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(profileService.getMyProfile(user));
    }

    /**
     * Cambia las preferencias de presentacion. No toca ningun dato medido.
     */
    @PutMapping("/preferences")
    public ResponseEntity<ProfileDto> updatePreferences(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody PreferencesRequest request
    ) {
        return ResponseEntity.ok(profileService.updatePreferences(user, request));
    }

    @GetMapping("/metrics")
    public ResponseEntity<List<BodyMetricDto>> getMetricsHistory(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(profileService.getMetricsHistory(user));
    }

    @PostMapping("/metrics")
    public ResponseEntity<BodyMetricDto> addMetric(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody BodyMetricRequest request
    ) {
        return ResponseEntity.ok(profileService.addMetric(user, request));
    }

    @PostMapping("/photo")
    public ResponseEntity<Map<String, String>> uploadPhoto(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(Map.of("url", profileService.uploadPhoto(file)));
    }
}
