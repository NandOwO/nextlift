package com.nexlift.api.services;

import com.nexlift.api.dtos.WeightLogDto;
import com.nexlift.api.dtos.WeightLogRequest;
import com.nexlift.api.models.User;
import com.nexlift.api.models.WeightLog;
import com.nexlift.api.repositories.UserRepository;
import com.nexlift.api.repositories.WeightLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class WeightLogService {

    private final WeightLogRepository weightLogRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<WeightLogDto> getWeightHistory(User user) {
        return weightLogRepository.findByUserIdOrderByLoggedDateAsc(user.getId())
                .stream().map(this::mapToDto).toList();
    }

    @Transactional
    public WeightLogDto logWeight(User user, WeightLogRequest request) {
        // Un registro por dia: si ya existe el de esa fecha se actualiza.
        WeightLog log = weightLogRepository
                .findByUserIdAndLoggedDate(user.getId(), request.getLoggedDate())
                .orElseGet(WeightLog::new);

        log.setUser(userRepository.getReferenceById(user.getId()));
        log.setLoggedDate(request.getLoggedDate());
        log.setWeight(request.getWeight());
        log.setNotes(request.getNotes());

        return mapToDto(weightLogRepository.save(log));
    }

    private WeightLogDto mapToDto(WeightLog log) {
        WeightLogDto dto = new WeightLogDto();
        dto.setId(log.getId());
        dto.setLoggedDate(log.getLoggedDate());
        dto.setWeight(log.getWeight());
        dto.setNotes(log.getNotes());
        return dto;
    }
}
