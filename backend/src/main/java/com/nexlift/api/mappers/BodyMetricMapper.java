package com.nexlift.api.mappers;

import com.nexlift.api.dtos.BodyMetricDto;
import com.nexlift.api.models.BodyMetric;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface BodyMetricMapper {
    BodyMetricDto toDto(BodyMetric metric);
    List<BodyMetricDto> toDtoList(List<BodyMetric> metrics);
}
