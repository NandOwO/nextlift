package com.nexlift.api.mappers;

import com.nexlift.api.dtos.ExerciseDto;
import com.nexlift.api.models.Exercise;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface ExerciseMapper {
    ExerciseDto toDto(Exercise exercise);
    List<ExerciseDto> toDtoList(List<Exercise> exercises);
    Exercise toEntity(ExerciseDto dto);
}
