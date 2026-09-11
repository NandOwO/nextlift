package com.nexlift.api.services;

import com.nexlift.api.exceptions.UnauthorizedException;
import com.nexlift.api.models.RefreshToken;
import com.nexlift.api.models.User;
import com.nexlift.api.repositories.RefreshTokenRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RefreshTokenServiceTest {

    private final RefreshTokenRepository repo = mock(RefreshTokenRepository.class);
    private final RefreshTokenService servicio = new RefreshTokenService(repo);
    private final User usuario = User.builder().id(UUID.randomUUID()).email("a@b.c").build();

    @BeforeEach
    void configurar() {
        // @Value no se resuelve fuera de Spring; sin esto los tokens nacerian caducados.
        ReflectionTestUtils.setField(servicio, "diasDeVida", 30L);
        when(repo.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void guardaElHashYNoElToken() {
        String enClaro = servicio.emitir(usuario);

        ArgumentCaptor<RefreshToken> guardado = ArgumentCaptor.forClass(RefreshToken.class);
        verify(repo).save(guardado.capture());

        assertThat(enClaro).hasSizeGreaterThanOrEqualTo(40);
        assertThat(guardado.getValue().getTokenHash())
                .isNotEqualTo(enClaro)
                .matches("[0-9a-f]{64}");       // SHA-256 en hexadecimal
        assertThat(guardado.getValue().getExpiresAt()).isAfter(Instant.now().plus(Duration.ofDays(29)));
    }

    @Test
    void cadaEmisionEsDistinta() {
        assertThat(servicio.emitir(usuario)).isNotEqualTo(servicio.emitir(usuario));
    }

    @Test
    void rotarRevocaElUsadoYEmiteOtro() {
        RefreshToken vigente = RefreshToken.builder().user(usuario).tokenHash("h")
                .expiresAt(Instant.now().plus(Duration.ofDays(1))).revoked(false).build();
        when(repo.findByTokenHash(anyString())).thenReturn(Optional.of(vigente));

        RefreshTokenService.Rotacion r = servicio.rotar("cualquiera");

        assertThat(vigente.isRevoked()).isTrue();
        assertThat(r.tokenEnClaro()).isNotBlank();
        assertThat(r.usuario()).isSameAs(usuario);
        verify(repo, never()).revocarTodosDe(any());
    }

    /**
     * Un token ya usado que vuelve a aparecer solo puede ser una copia. La
     * respuesta correcta es cerrar TODAS las sesiones de esa persona, no solo
     * rechazar esa peticion.
     */
    @Test
    void reutilizarUnTokenRevocadoCierraTodasLasSesiones() {
        RefreshToken usado = RefreshToken.builder().user(usuario).tokenHash("h")
                .expiresAt(Instant.now().plus(Duration.ofDays(1))).revoked(true).build();
        when(repo.findByTokenHash(anyString())).thenReturn(Optional.of(usado));

        assertThatThrownBy(() -> servicio.rotar("copiado"))
                .isInstanceOf(UnauthorizedException.class);
        verify(repo).revocarTodosDe(usuario.getId());
    }

    @Test
    void unTokenCaducadoNoRotaNiCierraNada() {
        RefreshToken caducado = RefreshToken.builder().user(usuario).tokenHash("h")
                .expiresAt(Instant.now().minus(Duration.ofMinutes(1))).revoked(false).build();
        when(repo.findByTokenHash(anyString())).thenReturn(Optional.of(caducado));

        assertThatThrownBy(() -> servicio.rotar("viejo")).isInstanceOf(UnauthorizedException.class);
        verify(repo, never()).revocarTodosDe(any());
        verify(repo, never()).save(any());
    }

    @Test
    void unTokenDesconocidoEsUn401NoUn500() {
        when(repo.findByTokenHash(anyString())).thenReturn(Optional.empty());
        assertThatThrownBy(() -> servicio.rotar("inventado")).isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void revocarUnTokenDesconocidoNoFalla() {
        when(repo.findByTokenHash(anyString())).thenReturn(Optional.empty());
        servicio.revocar("inventado");   // idempotente: cerrar sesion dos veces no es un error
    }
}
