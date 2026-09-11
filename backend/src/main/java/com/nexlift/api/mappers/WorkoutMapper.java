package com.nexlift.api.mappers;

import com.nexlift.api.dtos.ExerciseSwapDto;
import com.nexlift.api.dtos.SetLogDto;
import com.nexlift.api.dtos.WorkoutSessionDto;
import com.nexlift.api.models.SessionExerciseSwap;
import com.nexlift.api.models.SetLog;
import com.nexlift.api.models.WorkoutSession;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

/**
 * Ya no hacen falta los @Mapping de "setLogs -> logs" ni "completed -> isCompleted":
 * al quitar @Builder de los DTO, los nombres de propiedad coinciden por si solos.
 * Solo quedan los mapeos que de verdad cambian de forma (una entidad a su id).
 */
@Mapper(componentModel = "spring", uses = {ExerciseMapper.class, RoutineMapper.class})
public interface WorkoutMapper {

    WorkoutSessionDto toDto(WorkoutSession workoutSession);

    List<WorkoutSessionDto> toDtoList(List<WorkoutSession> sessions);

    @Mapping(source = "exercise.id", target = "exerciseId")
    @Mapping(source = "exercise.name", target = "exerciseName")
    SetLogDto toDto(SetLog setLog);

    @Mapping(source = "originalExercise.id", target = "originalExerciseId")
    @Mapping(source = "replacementExercise", target = "replacement")
    ExerciseSwapDto toDto(SessionExerciseSwap swap);
}
