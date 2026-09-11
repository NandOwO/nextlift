package com.nexlift.api.services;

import com.nexlift.api.dtos.CalendarDayDto;
import com.nexlift.api.dtos.CalendarRow;
import com.nexlift.api.dtos.CalendarSummaryDto;
import com.nexlift.api.dtos.SetLogDto;
import com.nexlift.api.dtos.WorkoutSessionDto;
import com.nexlift.api.exceptions.BadRequestException;
import com.nexlift.api.exceptions.ConflictException;
import com.nexlift.api.exceptions.NotFoundException;
import com.nexlift.api.mappers.WorkoutMapper;
import com.nexlift.api.models.Exercise;
import com.nexlift.api.models.RoutineDay;
import com.nexlift.api.models.RoutineExercise;
import com.nexlift.api.models.SessionExerciseSwap;
import com.nexlift.api.models.SetLog;
import com.nexlift.api.models.User;
import com.nexlift.api.models.WorkoutSession;
import com.nexlift.api.repositories.ExerciseRepository;
import com.nexlift.api.repositories.RoutineDayRepository;
import com.nexlift.api.repositories.SessionExerciseSwapRepository;
import com.nexlift.api.repositories.SetLogRepository;
import com.nexlift.api.repositories.UserRepository;
import com.nexlift.api.repositories.WorkoutSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class WorkoutSessionService {

    /** Tope de sesiones que se leen para reconstruir la racha. */
    private static final int MAX_SESIONES_RACHA = 500;

    /**
     * Zona con la que se decide a que dia natural pertenece un entrenamiento.
     * <p>
     * Las marcas de tiempo se guardan como instantes absolutos, pero "los dias que
     * entrené este mes" y "la racha" son conceptos de calendario y necesitan una
     * zona. Se usa la del servidor; cuando el perfil guarde la zona del usuario,
     * este es el unico sitio que hay que cambiar.
     */
    private static final ZoneId ZONA_CALENDARIO = ZoneId.systemDefault();

    private final WorkoutSessionRepository sessionRepository;
    private final RoutineDayRepository routineDayRepository;
    private final SetLogRepository setLogRepository;
    private final ExerciseRepository exerciseRepository;
    private final SessionExerciseSwapRepository swapRepository;
    private final UserRepository userRepository;
    private final WorkoutMapper workoutMapper;
    private final AnalysisService analysisService;

    @Transactional
    public WorkoutSessionDto startSession(User user, UUID routineDayId) {
        // Si ya hay una sesion abierta: se reutiliza si es del mismo dia,
        // y si no se cierra para no dejar dos activas a la vez.
        Optional<WorkoutSession> activaOpt = sessionRepository.findByUserIdAndIsCompletedFalse(user.getId());
        if (activaOpt.isPresent()) {
            WorkoutSession activa = activaOpt.get();
            if (activa.getRoutineDay() != null && activa.getRoutineDay().getId().equals(routineDayId)) {
                return workoutMapper.toDto(activa);
            }
            activa.setCompleted(true);
            activa.setEndTime(Instant.now());
            sessionRepository.save(activa);
        }

        RoutineDay routineDay = getRoutineDayOwnedBy(routineDayId, user);

        WorkoutSession session = WorkoutSession.builder()
                .user(userRepository.getReferenceById(user.getId()))
                .routineDay(routineDay)
                .isCompleted(false)
                .build();

        // saveAndFlush y no save: @CreationTimestamp rellena startTime cuando se
        // ejecuta el INSERT, y save() lo deja para el final de la transaccion.
        // Sin el flush, la respuesta de esta llamada saldria sin hora de inicio
        // y el cronometro del entrenamiento arrancaria desde cero.
        return workoutMapper.toDto(sessionRepository.saveAndFlush(session));
    }

    /**
     * Registra una serie.
     * <p>
     * Es idempotente si el cliente envía {@code clientId}: reenviar la misma
     * serie devuelve la que ya existe en lugar de duplicarla. Lo necesita el
     * modo sin conexión, que reenvía la cola al recuperar señal y puede repetir
     * un envío si el corte pilla la sincronización a medias.
     */
    @Transactional
    public SetLogDto logSet(User user, UUID sessionId, SetLogDto request) {
        // La comprobación va ANTES de validar la sesión: una serie ya registrada
        // debe poder confirmarse aunque el entrenamiento se haya cerrado entre
        // medias, que es exactamente lo que pasa al sincronizar al terminar.
        if (request.getClientId() != null) {
            var yaExiste = setLogRepository.findByClientId(request.getClientId());
            if (yaExiste.isPresent()) {
                SetLog previa = yaExiste.get();
                if (!previa.getWorkoutSession().getUser().getId().equals(user.getId())) {
                    throw new NotFoundException("Serie no encontrada.");
                }
                SetLogDto dto = workoutMapper.toDto(previa);
                // No se vuelve a celebrar: el récord ya se anunció la primera vez.
                dto.setPersonalRecord(false);
                return dto;
            }
        }

        WorkoutSession session = getSessionValidated(user, sessionId);
        Exercise exercise = exerciseRepository.findById(request.getExerciseId())
                .orElseThrow(() -> new NotFoundException("Ejercicio no encontrado."));

        SetLog setLog = SetLog.builder()
                .workoutSession(session)
                .exercise(exercise)
                .setNumber(request.getSetNumber())
                .weightKg(request.getWeightKg())
                .reps(request.getReps())
                .rpe(request.getRpe())
                .isWarmup(request.isWarmup())
                .clientId(request.getClientId())
                .build();

        // Mismo motivo que en startSession: sin flush, loggedAt saldria vacio.
        SetLog guardado = setLogRepository.saveAndFlush(setLog);

        SetLogDto dto = workoutMapper.toDto(guardado);
        // Se comprueba DESPUES de guardar y excluyendo esta misma serie, para
        // comparar contra todo lo anterior sin contarse a si misma.
        dto.setPersonalRecord(analysisService.esRecord(
                user, exercise.getId(), guardado.getId(),
                guardado.getWeightKg(), guardado.getReps(), guardado.isWarmup()));
        return dto;
    }

    /**
     * Sustituye un ejercicio SOLO dentro de esta sesion.
     * <p>
     * La plantilla de la rutina no se toca y las series ya registradas tampoco:
     * la sustitucion se guarda aparte y se aplica al construir el DTO. Antes este
     * metodo reescribia el {@code RoutineExercise} (la rutina quedaba cambiada
     * para siempre) y reasignaba los {@code SetLog} pasados, lo que falseaba el
     * historico del ejercicio original.
     */
    @Transactional
    public WorkoutSessionDto swapExercise(User user, UUID sessionId, UUID oldExerciseId, UUID newExerciseId) {
        WorkoutSession session = getSessionValidated(user, sessionId);

        UUID originalId = resolverEjercicioOriginal(session, oldExerciseId);

        Exercise nuevo = exerciseRepository.findById(newExerciseId)
                .orElseThrow(() -> new NotFoundException("El ejercicio de reemplazo no existe."));

        Optional<SessionExerciseSwap> existente =
                swapRepository.findByWorkoutSessionIdAndOriginalExerciseId(session.getId(), originalId);

        if (originalId.equals(newExerciseId)) {
            // Se vuelve al ejercicio de la plantilla: la sustitucion deja de existir.
            existente.ifPresent(swap -> {
                session.getExerciseSwaps().remove(swap);
                swapRepository.delete(swap);
            });
            return workoutMapper.toDto(sessionRepository.save(session));
        }

        if (existente.isPresent()) {
            existente.get().setReplacementExercise(nuevo);
        } else {
            SessionExerciseSwap swap = SessionExerciseSwap.builder()
                    .workoutSession(session)
                    .originalExercise(exerciseRepository.getReferenceById(originalId))
                    .replacementExercise(nuevo)
                    .build();
            session.getExerciseSwaps().add(swap);
        }

        return workoutMapper.toDto(sessionRepository.save(session));
    }

    @Transactional
    public WorkoutSessionDto finishSession(User user, UUID sessionId) {
        WorkoutSession session = getSessionValidated(user, sessionId);

        session.setCompleted(true);
        session.setEndTime(Instant.now());

        return workoutMapper.toDto(sessionRepository.save(session));
    }

    @Transactional(readOnly = true)
    public WorkoutSessionDto getActiveSession(User user) {
        return sessionRepository.findByUserIdAndIsCompletedFalse(user.getId())
                .map(workoutMapper::toDto)
                .orElseThrow(() -> new NotFoundException("No tienes ningún entrenamiento en curso."));
    }

    @Transactional(readOnly = true)
    public List<WorkoutSessionDto> getHistory(User user, int page, int size) {
        return workoutMapper.toDtoList(
                sessionRepository.findByUserIdOrderByStartTimeDesc(user.getId(), PageRequest.of(page, size)));
    }

    /**
     * Ultima serie registrada para cada ejercicio del dia, con la que la pantalla
     * de entrenamiento precarga pesos y repeticiones.
     */
    @Transactional(readOnly = true)
    public Map<UUID, SetLogDto> getRecentSetsForRoutine(User user, UUID routineDayId) {
        RoutineDay routineDay = getRoutineDayOwnedBy(routineDayId, user);

        Set<UUID> exerciseIds = new LinkedHashSet<>();
        if (routineDay.getExercises() != null) {
            for (RoutineExercise re : routineDay.getExercises()) {
                exerciseIds.add(re.getExercise().getId());
            }
        }
        // Una lista vacia produciria un IN sin elementos, que es un error de
        // sintaxis en la consulta nativa.
        if (exerciseIds.isEmpty()) {
            return Map.of();
        }

        Map<UUID, SetLogDto> recentSets = new HashMap<>();
        for (SetLog log : setLogRepository.findUltimaSeriePorEjercicio(user.getId(), exerciseIds)) {
            recentSets.put(log.getExercise().getId(), workoutMapper.toDto(log));
        }
        return recentSets;
    }

    /**
     * Resumen mensual del calendario: dias entrenados, racha actual y una entrada
     * por sesion con su duracion y volumen.
     */
    @Transactional(readOnly = true)
    public CalendarSummaryDto getCalendarDates(User user, int month, int year) {
        LocalDate primerDia = LocalDate.of(year, month, 1);
        Instant desde = primerDia.atStartOfDay(ZONA_CALENDARIO).toInstant();
        Instant hasta = primerDia.plusMonths(1).atStartOfDay(ZONA_CALENDARIO).toInstant();

        List<CalendarRow> filas = sessionRepository.findCalendarRows(user.getId(), desde, hasta);

        List<CalendarDayDto> dayDtos = new ArrayList<>(filas.size());
        Set<LocalDate> diasDelMes = new LinkedHashSet<>();

        for (CalendarRow fila : filas) {
            LocalDate dia = LocalDate.ofInstant(fila.startTime(), ZONA_CALENDARIO);
            diasDelMes.add(dia);

            String nombre = fila.routineDayName() != null ? fila.routineDayName() : "Rutina";

            CalendarDayDto dto = new CalendarDayDto();
            dto.setDate(dia.toString());
            dto.setName(nombre);
            dto.setTag(clasificarDia(nombre));
            dto.setTotalVolumeKg(fila.totalVolumeKg() != null ? fila.totalVolumeKg() : 0.0);
            if (fila.endTime() != null) {
                dto.setDurationMinutes((int) Duration.between(fila.startTime(), fila.endTime()).toMinutes());
            }
            dayDtos.add(dto);
        }

        CalendarSummaryDto summary = new CalendarSummaryDto();
        summary.setCurrentStreak(calcularRacha(user));
        summary.setDaysTrainedThisMonth(diasDelMes.size());
        summary.setDays(dayDtos);
        return summary;
    }

    @Transactional(readOnly = true)
    public List<WorkoutSessionDto> getSessionsByDate(User user, String date) {
        LocalDate dia = LocalDate.parse(date);
        return workoutMapper.toDtoList(
                sessionRepository.findByUserIdAndIsCompletedTrueAndStartTimeBetweenOrderByStartTimeDesc(
                        user.getId(),
                        dia.atStartOfDay(ZONA_CALENDARIO).toInstant(),
                        dia.plusDays(1).atStartOfDay(ZONA_CALENDARIO).toInstant()));
    }

    // ---------------------------------------------------------------
    // Auxiliares
    // ---------------------------------------------------------------

    /**
     * Devuelve el id del ejercicio de la PLANTILLA que corresponde al que el
     * cliente quiere cambiar.
     * <p>
     * Si el usuario ya habia sustituido A por B y ahora cambia B por C, lo que hay
     * que actualizar es la sustitucion de A, no crear una segunda de B. Asi nunca
     * se encadenan sustituciones.
     */
    private UUID resolverEjercicioOriginal(WorkoutSession session, UUID exerciseId) {
        boolean enPlantilla = session.getRoutineDay().getExercises().stream()
                .anyMatch(re -> re.getExercise().getId().equals(exerciseId));
        if (enPlantilla) {
            return exerciseId;
        }

        return session.getExerciseSwaps().stream()
                .filter(swap -> swap.getReplacementExercise().getId().equals(exerciseId))
                .map(swap -> swap.getOriginalExercise().getId())
                .findFirst()
                .orElseThrow(() -> new BadRequestException("Ese ejercicio no forma parte de esta rutina."));
    }

    /**
     * Dias consecutivos entrenados contando hacia atras. La racha sigue viva si el
     * ultimo entrenamiento fue hoy o ayer; en cuanto falta un dia intermedio, para.
     */
    private int calcularRacha(User user) {
        // La consulta devuelve marcas de tiempo ya ordenadas de mas reciente a
        // mas antigua; agrupar por dia conservando ese orden es un LinkedHashSet.
        Set<LocalDate> diasUnicos = new LinkedHashSet<>();
        for (Instant marca : sessionRepository.findFechasEntrenamiento(
                user.getId(), PageRequest.of(0, MAX_SESIONES_RACHA))) {
            diasUnicos.add(LocalDate.ofInstant(marca, ZONA_CALENDARIO));
        }
        List<LocalDate> dias = List.copyOf(diasUnicos);
        if (dias.isEmpty()) {
            return 0;
        }

        LocalDate hoy = LocalDate.now(ZONA_CALENDARIO);
        LocalDate esperado;
        if (dias.contains(hoy)) {
            esperado = hoy;
        } else if (dias.contains(hoy.minusDays(1))) {
            esperado = hoy.minusDays(1);
        } else {
            return 0;
        }

        int racha = 0;
        for (LocalDate dia : dias) {
            if (dia.equals(esperado)) {
                racha++;
                esperado = esperado.minusDays(1);
            } else if (dia.isBefore(esperado)) {
                break;
            }
        }
        return racha;
    }

    /** Etiqueta de color del calendario deducida del nombre del dia de rutina. */
    private String clasificarDia(String nombre) {
        String n = nombre.toLowerCase();
        if (n.contains("empuje") || n.contains("pecho") || n.contains("push")) {
            return "push";
        }
        if (n.contains("tiron") || n.contains("tirón") || n.contains("espalda") || n.contains("pull")) {
            return "pull";
        }
        if (n.contains("pierna") || n.contains("legs")) {
            return "legs";
        }
        return "other";
    }

    /**
     * Carga un dia de rutina exigiendo que pertenezca al usuario indicado.
     * <p>
     * La propiedad se comprueba dentro de la consulta, no despues: asi un id
     * ajeno devuelve "no encontrado" y no llega a cargarse en memoria.
     */
    private RoutineDay getRoutineDayOwnedBy(UUID routineDayId, User user) {
        return routineDayRepository.findByIdAndRoutineUserId(routineDayId, user.getId())
                .orElseThrow(() -> new NotFoundException("Día de rutina no encontrado."));
    }

    private WorkoutSession getSessionValidated(User user, UUID sessionId) {
        WorkoutSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new NotFoundException("Sesión no encontrada."));

        // Un 404 y no un 403: confirmar que la sesion existe pero es de otro
        // ya seria filtrar informacion.
        if (!session.getUser().getId().equals(user.getId())) {
            throw new NotFoundException("Sesión no encontrada.");
        }

        if (session.isCompleted()) {
            throw new ConflictException("Este entrenamiento ya está finalizado.");
        }

        return session;
    }
}
