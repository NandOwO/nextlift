package com.nexlift.api.repositories;

import com.nexlift.api.models.UserMetrics;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserMetricsRepository extends JpaRepository<UserMetrics, UUID> {
    Optional<UserMetrics> findFirstByUserIdOrderByRecordedAtDesc(UUID userId);
}
