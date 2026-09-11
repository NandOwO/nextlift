package com.nexlift.api.mappers;

import com.nexlift.api.dtos.RoutineDto;
import com.nexlift.api.models.Routine;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring", uses = {ExerciseMapper.class})
public interface RoutineMapper {
    RoutineDto toDto(Routine routine);
    Routine toEntity(RoutineDto routineDto);
    List<RoutineDto> toDtoList(List<Routine> routines);
}
