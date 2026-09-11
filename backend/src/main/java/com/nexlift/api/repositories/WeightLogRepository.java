package com.nexlift.api.repositories;

import com.nexlift.api.models.WeightLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;
import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface WeightLogRepository extends JpaRepository<WeightLog, UUID> {
    List<WeightLog> findByUserIdOrderByLoggedDateAsc(UUID userId);
    Optional<WeightLog> findByUserIdAndLoggedDate(UUID userId, LocalDate date);
}
