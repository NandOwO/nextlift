package com.nexlift.api.models;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

/**
 * Un token de refresco. Ver {@code V7__refresh_tokens.sql} para el porqué.
 * <p>
 * Solo se guarda el hash: el token en claro lo tiene únicamente el cliente.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "refresh_tokens")
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "token_hash", nullable = false, unique = true)
    private String tokenHash;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(nullable = false)
    private boolean revoked;

    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    public boolean vigente() {
        return !revoked && expiresAt.isAfter(Instant.now());
    }
}
