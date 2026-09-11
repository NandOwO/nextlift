package com.nexlift.api.services;

import com.nexlift.api.dtos.ExerciseDto;
import com.nexlift.api.mappers.ExerciseMapper;
import com.nexlift.api.repositories.ExerciseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * El catalogo de ejercicios son ~1.300 filas que no cambian entre despliegues:
 * es el candidato perfecto para cachear en memoria. Antes se leia entero de
 * Supabase en cada apertura del selector de ejercicios.
 */
@Service
@RequiredArgsConstructor
public class ExerciseService {

    private final ExerciseRepository exerciseRepository;
    private final ExerciseMapper exerciseMapper;

    @Cacheable("exercises")
    @Transactional(readOnly = true)
    public List<ExerciseDto> getAllExercises() {
        return exerciseMapper.toDtoList(exerciseRepository.findAll());
    }

    @Cacheable(value = "exercisesByMuscle", key = "#muscle")
    @Transactional(readOnly = true)
    public List<ExerciseDto> getExercisesByMuscle(String muscle) {
        return exerciseMapper.toDtoList(exerciseRepository.findByTargetMuscle(muscle));
    }

    /** La busqueda libre no se cachea: el espacio de claves es ilimitado. */
    @Transactional(readOnly = true)
    public List<ExerciseDto> searchExercises(String query) {
        return exerciseMapper.toDtoList(exerciseRepository.findByNameContainingIgnoreCase(query));
    }
}
