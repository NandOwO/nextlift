package com.nexlift.api.repositories;

import com.nexlift.api.models.Exercise;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface ExerciseRepository extends JpaRepository<Exercise, UUID> {

    List<Exercise> findByTargetMuscle(String targetMuscle);

    /**
     * Todos los ejercicios de varios grupos musculares en una consulta.
     * El generador de rutinas necesitaba antes una llamada por grupo y por dia.
     */
    List<Exercise> findByTargetMuscleIn(Collection<String> targetMuscles);

    List<Exercise> findByEquipment(String equipment);

    List<Exercise> findByNameContainingIgnoreCase(String name);
}
