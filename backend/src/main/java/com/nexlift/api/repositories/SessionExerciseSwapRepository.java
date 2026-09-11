package com.nexlift.api.repositories;

import com.nexlift.api.models.SessionExerciseSwap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface SessionExerciseSwapRepository extends JpaRepository<SessionExerciseSwap, UUID> {

    /** Una sustitucion por ejercicio y sesion: si ya existe se reescribe en vez de duplicar. */
    Optional<SessionExerciseSwap> findByWorkoutSessionIdAndOriginalExerciseId(UUID sessionId, UUID originalExerciseId);
}
