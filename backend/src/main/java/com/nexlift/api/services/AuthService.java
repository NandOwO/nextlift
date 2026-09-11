package com.nexlift.api.services;

import com.nexlift.api.dtos.AuthRequest;
import com.nexlift.api.dtos.AuthResponse;
import com.nexlift.api.dtos.RegisterRequest;
import com.nexlift.api.dtos.RefreshRequest;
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
    private final RefreshTokenService refreshTokens;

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

        return respuesta(user, "Usuario registrado exitosamente");
    }

    // Ya no es readOnly: emitir el token de refresco escribe una fila.
    @Transactional
    public AuthResponse login(AuthRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()
                )
        );

        var user = repository.findByEmail(request.getEmail())
                .orElseThrow();

        return respuesta(user, "Login exitoso");
    }

    /**
     * Cambia un token de refresco por un par nuevo. Ver
     * {@link RefreshTokenService#rotar} para la rotación y qué pasa si el
     * token ya estaba usado.
     */
    @Transactional
    public AuthResponse refresh(RefreshRequest request) {
        var rotacion = refreshTokens.rotar(request.getRefreshToken());
        var user = rotacion.usuario();

        return AuthResponse.builder()
                .token(jwtService.generateToken(user))
                .refreshToken(rotacion.tokenEnClaro())
                .message("Sesión renovada")
                .user(usuarioDto(user))
                .build();
    }

    /**
     * Cierra la sesión de verdad. Sin esto, borrar los tokens del móvil no
     * impedía que una copia siguiera valiendo hasta caducar.
     */
    @Transactional
    public void logout(RefreshRequest request) {
        refreshTokens.revocar(request.getRefreshToken());
    }

    /** Login y registro devuelven lo mismo: acceso, refresco y quién eres. */
    private AuthResponse respuesta(User user, String mensaje) {
        return AuthResponse.builder()
                .token(jwtService.generateToken(user))
                .refreshToken(refreshTokens.emitir(user))
                .message(mensaje)
                .user(usuarioDto(user))
                .build();
    }

    private static AuthResponse.UserDto usuarioDto(User user) {
        return AuthResponse.UserDto.builder()
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .build();
    }
}
