package com.nexlift.api.services;

import com.nexlift.api.dtos.BodyMetricDto;
import com.nexlift.api.dtos.BodyMetricRequest;
import com.nexlift.api.dtos.PreferencesRequest;
import com.nexlift.api.dtos.WeightLogRequest;
import com.nexlift.api.dtos.ProfileDto;
import com.nexlift.api.mappers.BodyMetricMapper;
import com.nexlift.api.models.BodyMetric;
import com.nexlift.api.models.User;
import com.nexlift.api.models.UserMetrics;
import com.nexlift.api.repositories.BodyMetricRepository;
import com.nexlift.api.repositories.ProfileRepository;
import com.nexlift.api.repositories.UserMetricsRepository;
import com.nexlift.api.repositories.UserRepository;
import com.nexlift.api.exceptions.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final BodyMetricRepository bodyMetricRepository;
    private final WeightLogService weightLogService;

    /**
     * Zona con la que se decide "hoy". Misma eleccion que en el resto de la app:
     * el dia de un registro es el dia del usuario, no el UTC del servidor.
     */
    private static final ZoneId ZONA = ZoneId.systemDefault();
    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final UserMetricsRepository userMetricsRepository;
    private final BodyMetricMapper bodyMetricMapper;
    private final FileStorageService fileStorageService;

    @Transactional(readOnly = true)
    public ProfileDto getMyProfile(User user) {
        var profile = profileRepository.findById(user.getId())
                .orElseThrow(() -> new NotFoundException("No encontramos tu perfil."));

        Optional<UserMetrics> metricsOpt =
                userMetricsRepository.findFirstByUserIdOrderByRecordedAtDesc(user.getId());

        return ProfileDto.builder()
                .fullName(profile.getFullName())
                .onboardingCompleted(profile.getOnboardingCompleted())
                .unitPreference(profile.getUnitPreference())
                .daysPerWeek(metricsOpt.map(UserMetrics::getDaysPerWeek).orElse(4))
                .trainingGoal(metricsOpt.map(UserMetrics::getTrainingGoal).orElse("desconocido"))
                .routineType(metricsOpt.map(UserMetrics::getRoutineType).orElse("desconocido"))
                .build();
    }

    /**
     * Guarda el sistema de unidades elegido.
     * <p>
     * Solo cambia como se ensenan los numeros; lo almacenado sigue en kg y cm.
     */
    @Transactional
    public ProfileDto updatePreferences(User user, PreferencesRequest request) {
        var profile = profileRepository.findById(user.getId())
                .orElseThrow(() -> new NotFoundException("Perfil no encontrado."));

        if (request.getUnitPreference() != null) {
            profile.setUnitPreference(request.getUnitPreference());
            profileRepository.save(profile);
        }
        return getMyProfile(user);
    }

    @Transactional(readOnly = true)
    public List<BodyMetricDto> getMetricsHistory(User user) {
        return bodyMetricMapper.toDtoList(
                bodyMetricRepository.findByUserIdOrderByRecordedAtDesc(user.getId()));
    }

    /**
     * Guarda una entrada de datos corporales.
     * <p>
     * El peso <b>no</b> se guarda aqui: va a weight_logs, que desde la V5 es la
     * unica tabla del peso corporal. Antes se escribia en las dos, cada una con
     * sus reglas —esta insertaba siempre, la otra actualizaba por dia— asi que
     * el mismo dia podia tener tres pesos distintos segun donde miraras, y el
     * peso registrado en Perfil no aparecia en Inicio.
     * <p>
     * Aqui se queda lo que solo esta aqui: el porcentaje de grasa y la foto.
     */
    @Transactional
    public BodyMetricDto addMetric(User user, BodyMetricRequest request) {
        LocalDate dia = request.getRecordedAt() != null ? request.getRecordedAt() : LocalDate.now(ZONA);

        if (request.getWeightKg() != null) {
            WeightLogRequest peso = new WeightLogRequest();
            peso.setWeight(request.getWeightKg());
            peso.setLoggedDate(dia);
            weightLogService.logWeight(user, peso);
        }

        // Sin grasa ni foto no hay nada que guardar aqui: seria una fila vacia
        // colgando de una fecha.
        if (request.getBodyFatPercentage() == null && request.getPhotoUrl() == null) {
            BodyMetricDto soloPeso = new BodyMetricDto();
            soloPeso.setWeightKg(request.getWeightKg());
            return soloPeso;
        }

        BodyMetric metric = BodyMetric.builder()
                .user(userRepository.getReferenceById(user.getId()))
                .bodyFatPercentage(request.getBodyFatPercentage())
                .photoUrl(request.getPhotoUrl())
                // Mediodia: una fecha suelta guardada a las 00:00 se puede
                // desplazar al dia anterior al leerla en otra zona horaria.
                .recordedAt(dia.atTime(12, 0).atZone(ZONA).toInstant())
                .build();

        return bodyMetricMapper.toDto(bodyMetricRepository.save(metric));
    }

    public String uploadPhoto(MultipartFile file) {
        return fileStorageService.storeFile(file);
    }
}
