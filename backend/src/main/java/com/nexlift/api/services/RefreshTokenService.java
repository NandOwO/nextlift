package com.nexlift.api.services;

import com.nexlift.api.exceptions.UnauthorizedException;
import com.nexlift.api.models.RefreshToken;
import com.nexlift.api.models.User;
import com.nexlift.api.repositories.RefreshTokenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Emite, rota y revoca tokens de refresco.
 * <p>
 * El token en claro son 32 bytes aleatorios en base64url: nunca se guarda,
 * solo su SHA-256. Compararlo por hash hace que la tabla no valga nada por sí
 * sola y evita tener que cifrar nada.
 */
@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private final RefreshTokenRepository repository;

    @Value("${jwt.refresh-expiration-days:30}")
    private long diasDeVida;

    private final SecureRandom aleatorio = new SecureRandom();

    /** Resultado de una rotación: el token nuevo en claro y a quién pertenece. */
    public record Rotacion(String tokenEnClaro, User usuario) { }

    @Transactional
    public String emitir(User usuario) {
        byte[] bytes = new byte[32];
        aleatorio.nextBytes(bytes);
        String enClaro = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        repository.save(RefreshToken.builder()
                .user(usuario)
                .tokenHash(hash(enClaro))
                .expiresAt(Instant.now().plus(Duration.ofDays(diasDeVida)))
                .revoked(false)
                .build());

        return enClaro;
    }

    /**
     * Cambia un token por otro. El usado queda revocado en la misma
     * transacción: si alguien lo hubiera copiado, la segunda vez que se
     * presente ya no vale, y se nota.
     * <p>
     * Un token revocado que vuelve a aparecer es señal de robo: se cierran
     * TODAS las sesiones del usuario. Es lo que recomienda el RFC 6819 y lo
     * que hace que la rotación sirva de algo.
     * <p>
     * {@code noRollbackFor}: la revocación masiva va seguida de una excepción,
     * y sin esto la transacción la desharía. Sería un cerrojo que se abre solo.
     */
    @Transactional(noRollbackFor = UnauthorizedException.class)
    public Rotacion rotar(String enClaro) {
        RefreshToken token = repository.findByTokenHash(hash(enClaro))
                .orElseThrow(() -> new UnauthorizedException("La sesión ha caducado. Vuelve a iniciar sesión."));

        if (token.isRevoked()) {
            repository.revocarTodosDe(token.getUser().getId());
            throw new UnauthorizedException("Esta sesión se cerró en otro dispositivo. Vuelve a iniciar sesión.");
        }
        if (!token.vigente()) {
            throw new UnauthorizedException("La sesión ha caducado. Vuelve a iniciar sesión.");
        }

        token.setRevoked(true);
        User usuario = token.getUser();
        return new Rotacion(emitir(usuario), usuario);
    }

    /** Cerrar sesión: el token deja de valer aunque no haya caducado. */
    @Transactional
    public void revocar(String enClaro) {
        repository.findByTokenHash(hash(enClaro)).ifPresent(t -> t.setRevoked(true));
    }

    /** Cada día a las 4:00 se tiran los caducados: ya no sirven ni para auditar. */
    @Scheduled(cron = "0 0 4 * * *")
    @Transactional
    public void limpiarCaducados() {
        repository.borrarCaducadosAntesDe(Instant.now());
    }

    private static String hash(String valor) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(valor.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible", e);
        }
    }
}
