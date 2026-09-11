package com.nexlift.api.services;

import com.nexlift.api.dtos.AuthRequest;
import com.nexlift.api.dtos.AuthResponse;
import com.nexlift.api.dtos.RegisterRequest;
import com.nexlift.api.models.Role;
import com.nexlift.api.models.User;
import com.nexlift.api.repositories.UserRepository;
import com.nexlift.api.security.JwtService;
import com.nexlift.api.exceptions.ConflictException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nexlift.api.models.Profile;
import com.nexlift.api.repositories.ProfileRepository;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository repository;
    private final ProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if(repository.existsByEmail(request.getEmail())) {
            throw new ConflictException("Ya existe una cuenta con ese correo.");
        }

        var user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.USER)
                .build();
        repository.save(user);

        var profile = Profile.builder()
                .user(user)
                .username(Profile.handleUnico(user.getId(), user.getName()))
                .fullName(user.getName())
                .onboardingCompleted(false)
                .unitPreference("kg")
                .build();
        profileRepository.save(profile);

        var jwtToken = jwtService.generateToken(user);
        var userDto = AuthResponse.UserDto.builder()
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .build();

        return AuthResponse.builder()
                .token(jwtToken)
                .message("Usuario registrado exitosamente")
                .user(userDto)
                .build();
    }

    @Transactional(readOnly = true)
    public AuthResponse login(AuthRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()
                )
        );

        var user = repository.findByEmail(request.getEmail())
                .orElseThrow();

        var jwtToken = jwtService.generateToken(user);
        var userDto = AuthResponse.UserDto.builder()
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .build();

        return AuthResponse.builder()
                .token(jwtToken)
                .message("Login exitoso")
                .user(userDto)
                .build();
    }
}
