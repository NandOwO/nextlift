package com.nexlift.api.services;

import com.nexlift.api.dtos.OnboardingRequest;
import com.nexlift.api.dtos.RoutineDto;
import com.nexlift.api.mappers.RoutineMapper;
import com.nexlift.api.models.Exercise;
import com.nexlift.api.models.Profile;
import com.nexlift.api.models.Routine;
import com.nexlift.api.models.RoutineDay;
import com.nexlift.api.models.RoutineExercise;
import com.nexlift.api.models.User;
import com.nexlift.api.models.UserMetrics;
import com.nexlift.api.repositories.ExerciseRepository;
import com.nexlift.api.repositories.ProfileRepository;
import com.nexlift.api.repositories.RoutineRepository;
import com.nexlift.api.repositories.UserMetricsRepository;
import com.nexlift.api.repositories.UserRepository;
import com.nexlift.api.exceptions.BadRequestException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RoutineGeneratorService {

    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final UserMetricsRepository userMetricsRepository;
    private final RoutineRepository routineRepository;
    private final ExerciseRepository exerciseRepository;
    private final RoutineMapper routineMapper;
    private final ExerciseScoringService scoring;
    private final DayTargetsService objetivosDelDia;
    private final MovementPatternService patrones;

    /** Ejercicios que se intentan colocar por dia de entrenamiento. */
    private static final int EJERCICIOS_POR_DIA = 5;

    @Transactional
    public void completeOnboarding(User user, OnboardingRequest request) {
        UserMetrics metrics = UserMetrics.builder()
                .userId(user.getId())
                .weightKg(request.getWeightKg())
                .heightCm(request.getHeightCm())
                .age(request.getAge())
                .sex(request.getSex())
                .activityLevel(request.getActivityLevel())
                .trainingGoal(request.getTrainingGoal())
                .routineType(request.getRoutineType())
                .trainingExperience(request.getTrainingExperience())
                .daysPerWeek(request.getDaysPerWeek())
                .build();
        userMetricsRepository.save(metrics);

        Profile profile = profileRepository.findById(user.getId()).orElseGet(() ->
                Profile.builder()
                        .user(userRepository.getReferenceById(user.getId()))
                        .username(Profile.handleUnico(user.getId(), user.getName()))
                        .fullName(user.getName())
                        .unitPreference(request.getUnitPreference() != null
                                ? request.getUnitPreference() : "kg")
                        .build());
        profile.setOnboardingCompleted(true);

        // Se fija siempre, no solo al crear el perfil: el registro ya lo crea con
        // "kg", asi que dentro del orElseGet la eleccion del cuestionario no se
        // habria aplicado nunca.
        if (request.getUnitPreference() != null) {
            profile.setUnitPreference(request.getUnitPreference());
        }
        profileRepository.save(profile);

        generateRoutine(user, metrics);
    }

    @Transactional
    public RoutineDto generateRoutineFromMetrics(User user) {
        UserMetrics latest = userMetricsRepository.findFirstByUserIdOrderByRecordedAtDesc(user.getId())
            .orElseThrow(() -> new BadRequestException("Completa el onboarding antes de generar una rutina."));
        return generateRoutine(user, latest);
    }

    private RoutineDto generateRoutine(User user, UserMetrics metrics) {
        String exp = lower(metrics.getTrainingExperience(), "principiante");
        String activity = lower(metrics.getActivityLevel(), "sedentario");
        String routineType = lower(metrics.getRoutineType(), "recommendation");
        String goal = lower(metrics.getTrainingGoal(), "hipertrofia");
        int days = metrics.getDaysPerWeek() != null ? metrics.getDaysPerWeek() : 3;

        // Principiantes y sedentarios no arrancan con splits de alta frecuencia.
        if (exp.contains("principiante") || activity.contains("sedentario")) {
            if (routineType.contains("arnold") || routineType.contains("push_pull_legs") || days > 4) {
                routineType = "recommendation";
                days = Math.min(days, 4);
            }
        }

        if (routineType.contains("recommendation") || routineType.isEmpty()) {
            if (days <= 3) {
                routineType = "full_body";
            } else if (days == 4) {
                routineType = "upper_lower";
            } else {
                routineType = "push_pull_legs";
            }
        }

        // Una sola sentencia UPDATE en lugar de cargar todas las rutinas
        // y guardarlas una a una dentro de un bucle.
        routineRepository.desactivarRutinasDe(user.getId());

        // Generar varias veces producia rutinas con el mismo nombre exacto,
        // indistinguibles en la lista. Se numeran a partir de la segunda.
        String nombre = nombreDisponible("Rutina " + formatRoutineName(routineType), user);
        Routine routine = Routine.builder()
                .user(userRepository.getReferenceById(user.getId()))
                .title(nombre)
                .name(nombre)
                .description("Generada basada en tu nivel (" + exp + ") y meta (" + goal + ")")
                .isActive(true)
                .days(new ArrayList<>())
                .build();

        List<String> dayLabels = resolveSplitToDayLabels(routineType, days);

        // El catalogo se lee UNA vez y se agrupa en memoria. Antes se consultaba
        // por musculo dentro de un doble bucle: hasta 18 viajes a la base para
        // generar una rutina de 6 dias.
        Map<String, List<Exercise>> porMusculo = cargarCatalogoPorMusculo(dayLabels);
        Set<UUID> usados = new HashSet<>();

        for (int i = 0; i < dayLabels.size(); i++) {
            String label = dayLabels.get(i);
            RoutineDay day = RoutineDay.builder()
                    .routine(routine)
                    .name(label)
                    .dayOrder(i + 1)
                    .exercises(new ArrayList<>())
                    .build();
            routine.getDays().add(day);

            List<String> targets = getTargetsForDay(label);
            List<Exercise> elegidos = componerDia(targets, porMusculo, usados, cuantosEjercicios(exp));

            int orden = 0;
            for (Exercise ex : elegidos) {
                usados.add(ex.getId());

                // Solo los dos primeros se prescriben como basico pesado. Un dia
                // entero de compuestos a 3 minutos de descanso son 25 minutos
                // sentado: a partir del tercero el movimiento sigue siendo
                // multiarticular, pero se entrena como accesorio.
                boolean comoBasico = scoring.esBasico(ex) && orden < 2;

                int[] setsReps = determineSetsAndReps(goal, exp, metrics.getAge(), activity,
                                                     comoBasico);

                day.getExercises().add(RoutineExercise.builder()
                        .routineDay(day)
                        .exercise(ex)
                        .exerciseOrder(orden++)
                        .targetSets(setsReps[0])
                        .targetReps(setsReps[1] + "-" + setsReps[2])
                        .restSeconds(comoBasico ? 180 : 90)
                        .build());
            }
        }

        return routineMapper.toDto(routineRepository.save(routine));
    }

    /**
     * Anade un numero al nombre si el usuario ya tiene una rutina asi.
     * "Rutina Push/Pull/Legs" -> "Rutina Push/Pull/Legs (2)".
     */
    private String nombreDisponible(String base, User user) {
        List<Routine> existentes = routineRepository.findByUserIdOrderByIsActiveDesc(user.getId());
        Set<String> usados = existentes.stream()
                .map(Routine::getTitle)
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.toSet());

        if (!usados.contains(base)) {
            return base;
        }
        for (int i = 2; i < 100; i++) {
            String candidato = base + " (" + i + ")";
            if (!usados.contains(candidato)) {
                return candidato;
            }
        }
        return base;
    }

    /**
     * Cuantos ejercicios lleva un dia segun la experiencia.
     * Antes eran siempre 5, tanto para quien empieza como para quien lleva anos.
     */
    private int cuantosEjercicios(String experiencia) {
        if (experiencia.contains("principiante")) return 4;
        if (experiencia.contains("avanzado")) return 6;
        return 5;
    }

    /**
     * Compone el dia: primero los basicos, despues los accesorios.
     * <p>
     * El generador anterior repartia los huecos a partes iguales entre grupos
     * musculares y dentro de cada grupo barajaba. Con un catalogo donde tres de
     * cada cuatro ejercicios son variantes de nicho, eso producia dias sin un
     * solo movimiento reconocible. Ahora se puntua cada candidato y se cogen los
     * mejores, garantizando al menos un basico por dia.
     */
    private List<Exercise> componerDia(List<String> targets,
                                       Map<String, List<Exercise>> porMusculo,
                                       Set<UUID> usados,
                                       int cuantos) {

        // Candidatos de todos los musculos del dia, sin repetir y sin los que ya
        // salieron en dias anteriores.
        List<Exercise> candidatos = new ArrayList<>();
        Set<UUID> vistos = new HashSet<>();
        for (String musculo : targets) {
            for (Exercise e : porMusculo.getOrDefault(musculo, List.of())) {
                if (vistos.add(e.getId()) && !usados.contains(e.getId())) {
                    candidatos.add(e);
                }
            }
        }
        if (candidatos.isEmpty()) {
            return List.of();
        }

        // De mejor a peor puntuacion. El desempate es aleatorio para que dos
        // rutinas generadas seguidas no salgan identicas.
        Collections.shuffle(candidatos);
        candidatos.sort(Comparator.comparingInt(scoring::puntuar).reversed());

        List<Exercise> seleccion = new ArrayList<>();
        Set<String> musculosCubiertos = new HashSet<>();

        // Familias ya usadas hoy. Sin esto salian tres remos al erguido
        // seguidos: son ejercicios distintos en la base pero el mismo
        // movimiento con otro agarre.
        Set<String> familias = new HashSet<>();

        // 1) Un ejemplar de cada patron exigible en la zona del dia.
        //
        //    Este paso es el que faltaba: sin el, un dia de Torso salia con
        //    cuatro empujes y ningun remo, y el recomendador se lo reprochaba
        //    despues. Componer el dia por patrones y no solo por puntuacion es
        //    lo que hace que una rutina generada este completa de verdad.
        for (MovementPatternService.Patron p : patrones.exigiblesEn(targets)) {
            if (seleccion.size() >= cuantos) break;

            for (Exercise e : candidatos) {
                if (!patrones.cumple(e, p)) continue;
                if (!familias.add(scoring.familia(e))) continue;
                seleccion.add(e);
                musculosCubiertos.add(e.getTargetMuscle());
                break;
            }
        }

        // 2) El resto, repartiendo entre musculos que aun no se han tocado, para
        //    que un dia de torso no acabe siendo cinco ejercicios de pecho.
        for (Exercise e : candidatos) {
            if (seleccion.size() >= cuantos) break;
            if (seleccion.contains(e)) continue;
            if (musculosCubiertos.contains(e.getTargetMuscle())) continue;
            if (!familias.add(scoring.familia(e))) continue;
            seleccion.add(e);
            musculosCubiertos.add(e.getTargetMuscle());
        }

        // 3) Si aun faltan huecos, se rellenan con los mejores que queden,
        //    todavia sin repetir familia.
        for (Exercise e : candidatos) {
            if (seleccion.size() >= cuantos) break;
            if (seleccion.contains(e)) continue;
            if (!familias.add(scoring.familia(e))) continue;
            seleccion.add(e);
        }

        // 4) Ultimo recurso: si el musculo del dia da para poco, mejor un dia
        //    algo mas corto que repetir el mismo movimiento tres veces.

        // Los basicos van primero en el dia, cuando queda energia.
        seleccion.sort(Comparator.comparing(scoring::esBasico).reversed());
        return seleccion;
    }

    /**
     * Devuelve el catalogo agrupado por musculo objetivo, leyendo solo los grupos
     * que la rutina va a necesitar y en una unica consulta.
     */
    private Map<String, List<Exercise>> cargarCatalogoPorMusculo(List<String> dayLabels) {
        Set<String> musculos = new HashSet<>();
        for (String label : dayLabels) {
            musculos.addAll(getTargetsForDay(label));
        }
        if (musculos.isEmpty()) {
            return Map.of();
        }

        Map<String, List<Exercise>> agrupado = new LinkedHashMap<>();
        for (Exercise ex : exerciseRepository.findByTargetMuscleIn(musculos)) {
            agrupado.computeIfAbsent(ex.getTargetMuscle(), k -> new ArrayList<>()).add(ex);
        }
        return agrupado;
    }

    private String lower(String valor, String porDefecto) {
        return valor != null ? valor.toLowerCase(Locale.ROOT) : porDefecto;
    }

    /**
     * Series y repeticiones segun objetivo, experiencia y tipo de movimiento.
     * <p>
     * Antes solo miraba el objetivo, asi que un principiante y alguien avanzado
     * recibian exactamente la misma prescripcion, y un curl llevaba el mismo
     * rango que una sentadilla.
     */
    private int[] determineSetsAndReps(String goal, String experiencia, Integer age,
                                       String activity, boolean basico) {
        int sets = 3;
        int repsMin = 8;
        int repsMax = 12;

        if (goal.contains("fuerza")) {
            sets = 4;
            repsMin = basico ? 4 : 6;
            repsMax = basico ? 6 : 10;
        } else if (goal.contains("resistencia") || goal.contains("perdida") || goal.contains("peso")) {
            sets = 3;
            repsMin = 12;
            repsMax = 15;
        } else {
            // Hipertrofia y recomposicion: los basicos algo mas pesados.
            repsMin = basico ? 6 : 10;
            repsMax = basico ? 10 : 15;
        }

        // Quien empieza necesita repetir el patron, no acumular series.
        if (experiencia.contains("principiante")) {
            sets = Math.min(sets, 3);
        } else if (experiencia.contains("avanzado") && basico) {
            sets += 1;
        }

        // A partir de 40 anos o con vida sedentaria se recorta volumen
        // para dar margen de recuperacion.
        if ((age != null && age > 40) || "sedentario".equals(activity)) {
            if (sets > 3) sets = 3;
        }

        return new int[]{sets, repsMin, repsMax};
    }

    private String formatRoutineName(String routineType) {
        if (routineType.contains("arnold")) return "Arnold Split";
        if (routineType.contains("push_pull")) return "Push/Pull/Legs";
        if (routineType.contains("upper_lower")) return "Torso/Pierna";
        if (routineType.contains("full_body")) return "Full Body";
        if (routineType.contains("bro")) return "Bro Split";
        return "Personalizada";
    }

    private List<String> resolveSplitToDayLabels(String tipoSplit, int daysCount) {
        List<String> labels = new ArrayList<>();
        String lower = tipoSplit.toLowerCase(Locale.ROOT);

        for (int i = 0; i < daysCount; i++) {
            if (lower.contains("ppl") || lower.contains("push")) {
                String[] cycle = {"Empuje", "Jalón", "Pierna"};
                labels.add(cycle[i % 3]);
            } else if (lower.contains("upper") || lower.contains("torso") || lower.contains("lower")) {
                String[] cycle = {"Torso", "Pierna"};
                labels.add(cycle[i % 2] + (i >= 2 ? " B" : " A"));
            } else if (lower.contains("arnold")) {
                String[] cycle = {"Pecho y Espalda", "Hombros y Brazos", "Pierna"};
                labels.add(cycle[i % 3]);
            } else if (lower.contains("bro")) {
                String[] cycle = {"Pecho y Tríceps", "Espalda y Bíceps", "Pierna y Hombros"};
                labels.add(cycle[i % 3]);
            } else {
                labels.add("Día " + (i + 1) + " - Full Body");
            }
        }
        return labels;
    }

    /**
     * Delegado en {@link DayTargetsService}: el recomendador necesita el mismo
     * mapa, y tenerlo duplicado hacia que los dos discreparan sobre el mismo dia.
     */
    private List<String> getTargetsForDay(String dayLabel) {
        return objetivosDelDia.paraNombreConReserva(dayLabel);
    }
}
