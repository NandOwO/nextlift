package com.nexlift.api.repositories;

import com.nexlift.api.models.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    /** Cerrar sesión en todos los dispositivos, o al cambiar la contraseña. */
    @Modifying
    @Query("UPDATE RefreshToken t SET t.revoked = true WHERE t.user.id = :userId AND t.revoked = false")
    int revocarTodosDe(@Param("userId") UUID userId);

    /** Limpieza diaria: los caducados ya no sirven ni para auditar. */
    @Modifying
    @Query("DELETE FROM RefreshToken t WHERE t.expiresAt < :limite")
    int borrarCaducadosAntesDe(@Param("limite") Instant limite);
}
