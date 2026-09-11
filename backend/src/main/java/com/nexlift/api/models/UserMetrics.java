package com.nexlift.api.models;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "user_metrics")
public class UserMetrics {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "weight_kg")
    private Double weightKg;

    @Column(name = "height_cm")
    private Double heightCm;

    private Integer age;
    private String sex;
    
    @Column(name = "activity_level")
    private String activityLevel;
    
    @Column(name = "training_goal")
    private String trainingGoal;
    
    @Column(name = "routine_type")
    private String routineType;
    
    @Column(name = "training_experience")
    private String trainingExperience;
    
    @Column(name = "days_per_week")
    private Integer daysPerWeek;
    
    @Column(name = "recorded_at", insertable = false, updatable = false)
    private Instant recordedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", insertable = false, updatable = false)
    private User user;
}
