package com.nexlift.api.services;

import com.nexlift.api.dtos.RoutineDayDto;
import com.nexlift.api.dtos.RoutineDto;
import com.nexlift.api.dtos.RoutineExerciseDto;
import com.nexlift.api.mappers.RoutineMapper;
import com.nexlift.api.models.Routine;
import com.nexlift.api.models.RoutineDay;
import com.nexlift.api.models.RoutineExercise;
import com.nexlift.api.models.User;
import com.nexlift.api.models.UserMetrics;
import com.nexlift.api.repositories.ExerciseRepository;
import com.nexlift.api.repositories.RoutineRepository;
import com.nexlift.api.repositories.UserMetricsRepository;
import com.nexlift.api.repositories.UserRepository;
import com.nexlift.api.exceptions.BadRequestException;
import com.nexlift.api.exceptions.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RoutineService {

    private final RoutineRepository routineRepository;
    private final ExerciseRepository exerciseRepository;
    private final UserRepository userRepository;
    private final RoutineMapper routineMapper;
    private final UserMetricsRepository userMetricsRepository;
    private final ExpressWorkoutService express;

    /**
     * Las lecturas van en transaccion de solo lectura por dos motivos: con
     * {@code open-in-view: false} el mapeo a DTO recorre colecciones perezosas
     * (dias, ejercicios) y necesita la sesion abierta; y al ser readOnly
     * Hibernate se ahorra el seguimiento de cambios de todo lo que carga.
     * El N+1 lo absorbe {@code default_batch_fetch_size}.
     */
    @Transactional(readOnly = true)
    public List<RoutineDto> getUserRoutines(User user) {
        return routineMapper.toDtoList(routineRepository.findByUserIdAndIsExpressFalseOrderByIsActiveDesc(user.getId()));
    }

    @Transactional(readOnly = true)
    public RoutineDto getRoutineById(User user, UUID routineId) {
        return routineMapper.toDto(getRoutineOwnedBy(routineId, user));
    }

    @Transactional
    public RoutineDto createRoutine(User user, RoutineDto routineDto) {
        // Solo puede haber una rutina activa a la vez. Esto va lo primero porque
        // el UPDATE masivo limpia el contexto de persistencia: cualquier entidad
        // cargada antes quedaria desincronizada.
        //
        // Sin esto, crear una rutina en el editor (que la manda activa) dejaba
        // dos activas junto a la generada, y cual mandaba dependia del orden en
        // que las devolviera la consulta.
        if (routineDto.isActive()) {
            routineRepository.desactivarRutinasDe(user.getId());
        }

        Routine routine = routineMapper.toEntity(routineDto);
        routine.setUser(userRepository.getReferenceById(user.getId()));

        // El cliente no decide estos campos aunque los mande en el cuerpo:
        // el id lo genera la base y el token de compartir solo lo crea /share.
        routine.setId(null);
        routine.setShareToken(null);
        routine.setShareDescription(null);

        // Cerrar la relacion en ambos sentidos para que el cascade persista
        // dias y ejercicios junto con la rutina.
        if (routine.getDays() != null) {
            routine.getDays().forEach(day -> {
                day.setRoutine(routine);
                if (day.getExercises() != null) {
                    day.getExercises().forEach(ex -> ex.setRoutineDay(day));
                }
            });
        }

        return routineMapper.toDto(routineRepository.save(routine));
    }


    /**
     * Reemplaza el contenido de una rutina existente.
     * <p>
     * Hasta ahora no existia: el editor llamaba a createRoutine tambien al editar,
     * asi que cada guardado creaba una rutina NUEVA en vez de actualizar la que
     * se estaba editando. Se conserva el id de la rutina y se reconstruyen dias y
     * ejercicios; orphanRemoval borra los que ya no estan.
     */
    @Transactional
    public RoutineDto updateRoutine(User user, UUID routineId, RoutineDto dto) {
        Routine routine = getRoutineOwnedBy(routineId, user);

        routine.setTitle(dto.getTitle());
        routine.setName(dto.getName() != null ? dto.getName() : dto.getTitle());
        routine.setDescription(dto.getDescription());

        // Se vacia la coleccion existente en lugar de asignar otra lista nueva:
        // Hibernate necesita seguir gestionando la misma instancia para que
        // orphanRemoval elimine los dias que el usuario haya quitado.
        routine.getDays().clear();

        if (dto.getDays() != null) {
            int ordenDia = 1;
            for (RoutineDayDto diaDto : dto.getDays()) {
                RoutineDay dia = RoutineDay.builder()
                        .routine(routine)
                        .name(diaDto.getName())
                        .dayOrder(diaDto.getDayOrder() != null ? diaDto.getDayOrder() : ordenDia)
                        .exercises(new ArrayList<>())
                        .build();

                int ordenEjercicio = 0;
                if (diaDto.getExercises() != null) {
                    for (RoutineExerciseDto exDto : diaDto.getExercises()) {
                        if (exDto.getExercise() == null || exDto.getExercise().getId() == null) {
                            throw new BadRequestException("Hay un ejercicio sin identificar en el día " + dia.getName() + ".");
                        }
                        dia.getExercises().add(RoutineExercise.builder()
                                .routineDay(dia)
                                .exercise(exerciseRepository.getReferenceById(exDto.getExercise().getId()))
                                .exerciseOrder(exDto.getExerciseOrder() != null ? exDto.getExerciseOrder() : ordenEjercicio)
                                .targetSets(exDto.getTargetSets())
                                .targetReps(exDto.getTargetReps())
                                .restSeconds(exDto.getRestSeconds())
                                .supersetGroupId(exDto.getSupersetGroupId())
                                .build());
                        ordenEjercicio++;
                    }
                }

                routine.getDays().add(dia);
                ordenDia++;
            }
        }

        return routineMapper.toDto(routineRepository.save(routine));
    }

    /**
     * Pasa una rutina guardada a ser la activa.
     * <p>
     * Es una operacion aparte de editar y no un campo mas del PUT. Editar y
     * activar son decisiones distintas: el editor manda {@code isActive: true}
     * en cada guardado, asi que si el PUT lo respetara, corregir una falta de
     * ortografia en una rutina archivada te la pondria como rutina del dia.
     * <p>
     * Hasta ahora no habia forma de cambiarla: solo la dejaba activa el
     * generador, de modo que con dos rutinas guardadas la unica manera de
     * seguir la otra era generar una tercera.
     */
    @Transactional
    public RoutineDto activarRutina(User user, UUID routineId) {
        // La propiedad se comprueba ANTES de tocar nada. Si el id es de otra
        // persona esto lanza 404, y lo importante es que no llegue a apagar las
        // rutinas de quien llama por un id que ni siquiera es suyo.
        getRoutineOwnedBy(routineId, user);

        // Limpia el contexto de persistencia, por eso la rutina se vuelve a
        // cargar justo despues: la instancia de arriba ya no es de fiar.
        routineRepository.desactivarRutinasDe(user.getId());

        Routine routine = getRoutineOwnedBy(routineId, user);
        routine.setActive(true);
        return routineMapper.toDto(routineRepository.save(routine));
    }

    @Transactional
    public void deleteRoutine(User user, UUID routineId) {
        routineRepository.delete(getRoutineOwnedBy(routineId, user));
    }

    @Transactional
    public UUID shareRoutine(User user, UUID routineId, String description) {
        Routine routine = getRoutineOwnedBy(routineId, user);

        if (routine.getShareToken() == null) {
            routine.setShareToken(UUID.randomUUID());
        }
        routine.setShareDescription(description);
        routineRepository.save(routine);

        return routine.getShareToken();
    }

    @Transactional
    public void unshareRoutine(User user, UUID routineId) {
        Routine routine = getRoutineOwnedBy(routineId, user);
        routine.setShareToken(null);
        routine.setShareDescription(null);
        routineRepository.save(routine);
    }

    @Transactional(readOnly = true)
    public RoutineDto getSharedRoutine(UUID shareToken) {
        return routineMapper.toDto(routineRepository.findByShareToken(shareToken)
                .orElseThrow(() -> new NotFoundException("Esta rutina compartida no existe o el enlace ha caducado.")));
    }

    @Transactional
    public RoutineDto importRoutine(User user, UUID shareToken) {
        // La copia entra como activa, asi que las demas se apagan. Va antes de
        // cargar nada: el UPDATE masivo limpia el contexto de persistencia.
        routineRepository.desactivarRutinasDe(user.getId());

        Routine original = routineRepository.findByShareToken(shareToken)
                .orElseThrow(() -> new NotFoundException("Esta rutina compartida no existe o el enlace ha caducado."));

        Routine copia = Routine.builder()
                .title(original.getTitle() + " (Importada)")
                .name(original.getName())
                .description(original.getDescription())
                .isActive(true)
                .user(userRepository.getReferenceById(user.getId()))
                .build();

        List<RoutineDay> diasCopiados = new ArrayList<>();
        if (original.getDays() != null) {
            for (RoutineDay day : original.getDays()) {
                RoutineDay diaCopiado = RoutineDay.builder()
                        .name(day.getName())
                        .dayOrder(day.getDayOrder())
                        .routine(copia)
                        .build();

                List<RoutineExercise> ejerciciosCopiados = new ArrayList<>();
                if (day.getExercises() != null) {
                    for (RoutineExercise ex : day.getExercises()) {
                        ejerciciosCopiados.add(RoutineExercise.builder()
                                .exercise(ex.getExercise())
                                .targetSets(ex.getTargetSets())
                                .targetReps(ex.getTargetReps())
                                .restSeconds(ex.getRestSeconds())
                                .exerciseOrder(ex.getExerciseOrder())
                                .routineDay(diaCopiado)
                                .build());
                    }
                }
                diaCopiado.setExercises(ejerciciosCopiados);
                diasCopiados.add(diaCopiado);
            }
        }
        copia.setDays(diasCopiados);

        return routineMapper.toDto(routineRepository.save(copia));
    }

    @Transactional
    /**
     * Sesion suelta a partir de lo que quieres entrenar y del tiempo que tienes.
     * <p>
     * Antes creaba un dia <b>vacio</b>: los minutos solo se usaban para escribir
     * la descripcion y entrabas a una pantalla de entrenamiento sin un solo
     * ejercicio. El reparto real lo hace {@link ExpressWorkoutService}.
     */
    public UUID createExpressRoutine(User user, String zone, int durationMinutes) {
        // Las express anteriores que nunca se empezaron sobran. Se limpian aqui
        // y no con una tarea programada: es el unico momento en que se crean,
        // asi que es el unico en que pueden acumularse.
        routineRepository.deleteAll(routineRepository.expressSinEmpezar(user.getId()));

        Routine expressRoutine = Routine.builder()
                .user(userRepository.getReferenceById(user.getId()))
                .title("Express: " + zone)
                .name("Express: " + zone)
                .description("Sesión suelta de " + zone.toLowerCase() + ", " + durationMinutes + " min")
                .isActive(false)
                .isExpress(true)
                .build();

        RoutineDay expressDay = RoutineDay.builder()
                .name(zone)
                .dayOrder(1)
                .routine(expressRoutine)
                .exercises(new ArrayList<>())
                .build();

        // El perfil afina las series y repeticiones. Si todavia no hay
        // cuestionario hecho, el servicio tira de valores razonables.
        UserMetrics metricas = userMetricsRepository
                .findFirstByUserIdOrderByRecordedAtDesc(user.getId())
                .orElse(null);

        express.componer(expressDay, zone, durationMinutes, metricas);

        expressRoutine.setDays(new ArrayList<>(List.of(expressDay)));
        Routine guardada = routineRepository.save(expressRoutine);

        return guardada.getDays().get(0).getId();
    }

    /**
     * Carga una rutina exigiendo que sea del usuario. La propiedad se comprueba
     * en la consulta, no despues, para que un id ajeno no llegue a memoria.
     */
    private Routine getRoutineOwnedBy(UUID routineId, User user) {
        return routineRepository.findByIdAndUserId(routineId, user.getId())
                .orElseThrow(() -> new NotFoundException("Rutina no encontrada."));
    }
}
