package com.nexlift.api.services;

import com.nexlift.api.dtos.ExerciseSuggestionDto;
import com.nexlift.api.exceptions.NotFoundException;
import com.nexlift.api.mappers.ExerciseMapper;
import com.nexlift.api.models.Exercise;
import com.nexlift.api.models.Routine;
import com.nexlift.api.models.RoutineDay;
import com.nexlift.api.models.RoutineExercise;
import com.nexlift.api.models.User;
import com.nexlift.api.repositories.ExerciseRepository;
import com.nexlift.api.repositories.RoutineRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Predicate;

/**
 * Mira un día de rutina ya escrito y propone qué le falta.
 * <p>
 * Generar una rutina de cero es la parte fácil. Lo que la gente hace de verdad
 * es tocar la suya: quitar un ejercicio que no le gusta, añadir uno que ha visto
 * en un vídeo, y acabar con un día de pecho sin ningún press. Esto revisa el día
 * tal y como está y señala los tres tipos de fallo que se repiten:
 * <ol>
 *   <li><b>Falta un patrón</b> — hay empuje pero ningún tirón, o sentadilla sin
 *       nada de cadena posterior.</li>
 *   <li><b>Músculo sin tocar</b> — el día entrena dorsal y bíceps, y el resto de
 *       la espalda se queda fuera.</li>
 *   <li><b>Variante rara</b> — hay un ejercicio de nicho donde cabe el
 *       equivalente normal, que es más fácil de cargar y de progresar.</li>
 * </ol>
 * Cada propuesta viaja con su motivo. Una lista de ejercicios sin explicación no
 * se distingue de una lista aleatoria.
 */
@Service
@RequiredArgsConstructor
public class ExerciseRecommenderService {

    private final RoutineRepository routineRepository;
    private final ExerciseRepository exerciseRepository;
    private final ExerciseScoringService scoring;
    private final ExerciseMapper exerciseMapper;
    private final DayTargetsService objetivosDelDia;
    private final MovementPatternService patrones;

    /** Nunca más de esto: una lista larga de sugerencias se ignora entera. */
    private static final int MAXIMO = 6;

    // -----------------------------------------------------------------
    // Familias musculares: qué se entrena junto en un mismo día
    // -----------------------------------------------------------------

    private static final List<String> EMPUJE = List.of("pectorals", "delts", "triceps");
    private static final List<String> TIRON  = List.of("lats", "upper back", "traps", "biceps");
    private static final List<String> PIERNA = List.of("quads", "hamstrings", "glutes", "calves");

    // -----------------------------------------------------------------
    // Patrones de movimiento
    // -----------------------------------------------------------------

    // -----------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<ExerciseSuggestionDto> recomendar(User user, UUID routineId, UUID dayId) {
        RoutineDay dia = buscarDia(user, routineId, dayId);

        List<Exercise> enElDia = dia.getExercises().stream()
                .map(RoutineExercise::getExercise)
                .filter(Objects::nonNull)
                .toList();

        Set<UUID> yaPuestos = new HashSet<>();
        Set<String> musculosPresentes = new HashSet<>();
        for (Exercise e : enElDia) {
            yaPuestos.add(e.getId());
            if (e.getTargetMuscle() != null) {
                musculosPresentes.add(e.getTargetMuscle().toLowerCase(Locale.ROOT));
            }
        }

        // Primero se cree lo que el día dice ser. Un día "Pecho y Tríceps" no
        // entrena hombro a propósito, y reclamárselo es no haber entendido la
        // rutina: es exactamente lo que pasaba cuando la zona se deducía siempre
        // de los ejercicios y se expandía a la familia entera.
        //
        // Solo cuando el nombre no dice nada ("Lunes", "Día duro") se mira lo que
        // hay dentro, que es lo único que queda.
        List<String> zona = objetivosDelDia.paraNombre(dia.getName())
                .orElseGet(() -> zonaDelDia(musculosPresentes));

        if (zona.isEmpty() || enElDia.isEmpty()) {
            return List.of();  // día vacío: para eso está el generador, no esto
        }

        Map<String, List<Exercise>> catalogo = catalogoDe(zona);

        List<ExerciseSuggestionDto> salida = new ArrayList<>();
        Set<UUID> propuestos = new HashSet<>();

        // Un musculo que ya cubre una propuesta de patron deja de ser un hueco:
        // sin esto salian dos tarjetas seguidas pidiendo lo mismo (un press
        // militar por "falta empuje vertical" y otro por "no tocas hombro").
        Set<String> cubiertos = new HashSet<>(musculosPresentes);

        proponerPatronesQueFaltan(enElDia, zona, catalogo, yaPuestos, propuestos, cubiertos, salida);

        // Los huecos de musculo solo se cuentan si al dia le falta ademas algun
        // patron. Un dia con press, press militar, dominada y remo esta bien
        // planteado: reprocharle que no dedique un ejercicio propio a la espalda
        // alta —que el remo ya trabaja— es pedanteria, y ademas un dia tiene
        // menos huecos que musculos tiene su zona, asi que siempre sobraria uno.
        if (!salida.isEmpty()) {
            proponerMusculosSinTocar(cubiertos, zona, catalogo, yaPuestos, propuestos, salida);
        }
        proponerAlternativasMejores(enElDia, catalogo, yaPuestos, propuestos, salida);

        return salida.size() > MAXIMO ? new ArrayList<>(salida.subList(0, MAXIMO)) : salida;
    }

    // -----------------------------------------------------------------
    // 1) Patrones que faltan
    // -----------------------------------------------------------------

    private void proponerPatronesQueFaltan(List<Exercise> enElDia,
                                           List<String> zona,
                                           Map<String, List<Exercise>> catalogo,
                                           Set<UUID> yaPuestos,
                                           Set<UUID> propuestos,
                                           Set<String> cubiertos,
                                           List<ExerciseSuggestionDto> salida) {

        for (MovementPatternService.Patron p : patrones.exigiblesEn(zona)) {
            if (salida.size() >= MAXIMO) return;

            if (!patrones.falta(enElDia, p)) continue;

            Exercise mejor = mejorCandidato(catalogo, p.musculos(), yaPuestos, propuestos,
                                            e -> patrones.cumple(e, p));
            if (mejor == null) continue;

            salida.add(construir(mejor, "patron", "A este día le falta " + p.nombre() + "."));
            propuestos.add(mejor.getId());
            if (mejor.getTargetMuscle() != null) {
                cubiertos.add(mejor.getTargetMuscle().toLowerCase(Locale.ROOT));
            }
        }
    }

    // -----------------------------------------------------------------
    // 2) Músculos de la zona que no se tocan
    // -----------------------------------------------------------------

    private void proponerMusculosSinTocar(Set<String> presentes,
                                          List<String> zona,
                                          Map<String, List<Exercise>> catalogo,
                                          Set<UUID> yaPuestos,
                                          Set<UUID> propuestos,
                                          List<ExerciseSuggestionDto> salida) {

        for (String musculo : zona) {
            if (salida.size() >= MAXIMO) return;
            if (presentes.contains(musculo)) continue;

            Exercise mejor = mejorCandidato(catalogo, List.of(musculo), yaPuestos, propuestos, e -> true);
            if (mejor == null) continue;

            salida.add(construir(mejor, "hueco",
                    "Este día no toca " + enCastellano(musculo) + "."));
            propuestos.add(mejor.getId());
        }
    }

    // -----------------------------------------------------------------
    // 3) Variantes raras que tienen un equivalente normal
    // -----------------------------------------------------------------

    private void proponerAlternativasMejores(List<Exercise> enElDia,
                                             Map<String, List<Exercise>> catalogo,
                                             Set<UUID> yaPuestos,
                                             Set<UUID> propuestos,
                                             List<ExerciseSuggestionDto> salida) {

        // Del peor hacia arriba: si solo cabe una sugerencia más, que sea la del
        // ejercicio más raro del día.
        List<Exercise> porPuntuacion = new ArrayList<>(enElDia);
        porPuntuacion.sort(Comparator.comparingInt(scoring::puntuar));

        for (Exercise actual : porPuntuacion) {
            if (salida.size() >= MAXIMO) return;

            int suyo = scoring.puntuar(actual);
            if (suyo >= 3 || actual.getTargetMuscle() == null) continue;  // ya es un ejercicio corriente

            Exercise mejor = mejorCandidato(catalogo,
                    List.of(actual.getTargetMuscle().toLowerCase(Locale.ROOT)),
                    yaPuestos, propuestos, e -> true);

            // Merece la pena solo si la mejora es clara; cambiar por algo
            // marginalmente mejor es hacer perder el tiempo.
            if (mejor == null || scoring.puntuar(mejor) < suyo + 4) continue;

            ExerciseSuggestionDto s = construir(mejor, "alternativa",
                    "Más directo que «" + actual.getName() + "» para el mismo músculo.");
            s.setReplacesExerciseId(actual.getId());
            s.setReplacesName(actual.getName());
            salida.add(s);
            propuestos.add(mejor.getId());
        }
    }

    // -----------------------------------------------------------------
    // Apoyo
    // -----------------------------------------------------------------

    /** El mejor candidato de esos músculos que aún no está ni puesto ni propuesto. */
    private Exercise mejorCandidato(Map<String, List<Exercise>> catalogo,
                                    List<String> musculos,
                                    Set<UUID> yaPuestos,
                                    Set<UUID> propuestos,
                                    Predicate<Exercise> filtro) {

        Exercise mejor = null;
        int mejorPuntos = Integer.MIN_VALUE;

        for (String m : musculos) {
            for (Exercise e : catalogo.getOrDefault(m, List.of())) {
                if (yaPuestos.contains(e.getId()) || propuestos.contains(e.getId())) continue;
                if (!filtro.test(e)) continue;

                int puntos = scoring.puntuar(e);
                if (puntos > mejorPuntos) {
                    mejorPuntos = puntos;
                    mejor = e;
                }
            }
        }
        return mejor;
    }

    /**
     * Qué familias toca este día. Un día puede ser mixto (torso completo), así
     * que se acumulan todas las que aparezcan en vez de quedarse con una.
     */
    private List<String> zonaDelDia(Set<String> presentes) {
        Set<String> zona = new LinkedHashSet<>();
        if (presentes.stream().anyMatch(EMPUJE::contains)) zona.addAll(EMPUJE);
        if (presentes.stream().anyMatch(TIRON::contains))  zona.addAll(TIRON);
        if (presentes.stream().anyMatch(PIERNA::contains)) zona.addAll(PIERNA);
        return new ArrayList<>(zona);
    }

    private Map<String, List<Exercise>> catalogoDe(List<String> musculos) {
        Map<String, List<Exercise>> agrupado = new LinkedHashMap<>();
        for (Exercise e : exerciseRepository.findByTargetMuscleIn(musculos)) {
            String clave = e.getTargetMuscle() == null ? "" : e.getTargetMuscle().toLowerCase(Locale.ROOT);
            agrupado.computeIfAbsent(clave, k -> new ArrayList<>()).add(e);
        }
        return agrupado;
    }

    private ExerciseSuggestionDto construir(Exercise e, String tipo, String motivo) {
        boolean basico = scoring.esBasico(e);
        return ExerciseSuggestionDto.builder()
                .exercise(exerciseMapper.toDto(e))
                .kind(tipo)
                .reason(motivo)
                .targetSets(basico ? 4 : 3)
                .targetReps(basico ? "6-8" : "10-12")
                .restSeconds(scoring.descansoSegundos(e))
                .build();
    }

    private RoutineDay buscarDia(User user, UUID routineId, UUID dayId) {
        Routine rutina = routineRepository.findByIdAndUserId(routineId, user.getId())
                .orElseThrow(() -> new NotFoundException("Rutina no encontrada."));

        return rutina.getDays().stream()
                .filter(d -> d.getId().equals(dayId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Día no encontrado en esta rutina."));
    }

    /** Nombres de músculo en castellano, para que el motivo se lea como una frase. */
    private String enCastellano(String musculo) {
        return switch (musculo) {
            case "pectorals" -> "pecho";
            case "delts" -> "hombro";
            case "triceps" -> "tríceps";
            case "biceps" -> "bíceps";
            case "lats" -> "dorsal";
            case "upper back" -> "espalda alta";
            case "traps" -> "trapecio";
            case "quads" -> "cuádriceps";
            case "hamstrings" -> "isquios";
            case "glutes" -> "glúteo";
            case "calves" -> "gemelo";
            default -> musculo;
        };
    }
}
