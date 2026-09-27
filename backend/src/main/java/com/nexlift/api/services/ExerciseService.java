package com.nexlift.api.services;

import com.nexlift.api.dtos.ExerciseDetailDto;
import com.nexlift.api.dtos.ExerciseDto;
import com.nexlift.api.mappers.ExerciseMapper;
import com.nexlift.api.exceptions.NotFoundException;
import com.nexlift.api.repositories.ExerciseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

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
    private final MuscleGroupService grupos;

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

    /**
     * La ficha de un ejercicio: como se hace y que trabaja.
     * <p>
     * Se cachea igual que el catalogo, por el mismo motivo: no cambia entre
     * despliegues. La clave es el id, asi que el espacio esta acotado a 1324.
     */
    @Cacheable(value = "exerciseDetail", key = "#id")
    @Transactional(readOnly = true)
    public ExerciseDetailDto getExerciseDetail(UUID id) {
        var ejercicio = exerciseRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Ese ejercicio no existe."));

        String principal = grupos.grupoDe(ejercicio.getTargetMuscle());

        // La principal fuera de las secundarias: pintarla dos veces en la
        // silueta no dice nada, y en la lista de texto sobra.
        List<String> secundarias = new ArrayList<>(grupos.gruposDe(ejercicio.getSecondaryMuscles()));
        secundarias.remove(principal);

        return ExerciseDetailDto.builder()
                .id(ejercicio.getId())
                .name(ejercicio.getName())
                .equipment(ejercicio.getEquipment())
                .imageUrl(ejercicio.getImageUrl())
                .primaryGroup(principal)
                .secondaryGroups(secundarias)
                .steps(enPasos(ejercicio.getInstructions()))
                .build();
    }

    /**
     * Parte las instrucciones en pasos.
     * <p>
     * El catalogo las trae como un parrafo corrido, y cada frase es un paso
     * natural ("Sujeta la barra...", "Cuelgate con los brazos..."). Leidas
     * como bloque, en un movil y entre serie y serie, no las lee nadie.
     * <p>
     * Se corta en el punto seguido de mayuscula, para no partir en "45 grados."
     * ni en abreviaturas.
     */
    private static List<String> enPasos(String texto) {
        if (texto == null || texto.isBlank()) return List.of();

        return Arrays.stream(texto.trim().split("(?<=\\.)\\s+(?=[A-ZÁÉÍÓÚÑ])"))
                .map(String::trim)
                .filter(p -> !p.isEmpty())
                .toList();
    }

    /** La busqueda libre no se cachea: el espacio de claves es ilimitado. */
    @Transactional(readOnly = true)
    public List<ExerciseDto> searchExercises(String query) {
        return exerciseMapper.toDtoList(exerciseRepository.findByNameContainingIgnoreCase(query));
    }
}
