package com.nexlift.api.services;

import com.nexlift.api.models.Exercise;
import com.nexlift.api.models.RoutineDay;
import com.nexlift.api.models.RoutineExercise;
import com.nexlift.api.models.UserMetrics;
import com.nexlift.api.repositories.ExerciseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Compone una sesión suelta a partir de dos cosas: qué quieres entrenar y
 * cuánto tiempo tienes.
 * <p>
 * Antes el entrenamiento express creaba <b>un día vacío</b>. Elegías "Torso, 30
 * minutos" y entrabas a una pantalla sin un solo ejercicio; los minutos solo se
 * usaban para escribir la descripción. Aquí es al revés: el tiempo es la
 * restricción que decide cuántos ejercicios caben.
 * <p>
 * La diferencia con {@link RoutineGeneratorService} es esa. El generador reparte
 * un número fijo de huecos entre los días de la semana; aquí no hay número fijo,
 * hay un presupuesto de segundos y se va gastando hasta que no cabe otro
 * ejercicio.
 */
@Service
@RequiredArgsConstructor
public class ExpressWorkoutService {

    private final ExerciseRepository exerciseRepository;
    private final DayTargetsService objetivosDelDia;
    private final MovementPatternService patrones;
    private final ExerciseScoringService scoring;

    /**
     * Lo que se tarda en hacer una serie, sin contar el descanso.
     * <p>
     * Es la misma cifra que usa la estimación de duración del panel. No es
     * exacta —una serie de sentadillas pesadas dura más que un curl— pero el
     * error se reparte y el total sale razonable.
     */
    private static final int SEGUNDOS_POR_SERIE = 40;

    /**
     * Parte del tiempo que no se reparte en ejercicios: llegar, calentar,
     * encontrar el banco libre. Sin este margen la sesión sale siempre larga.
     */
    private static final double MARGEN = 0.15;

    /** Ni un solo ejercicio por debajo de esto; con menos no es un entrenamiento. */
    private static final int MINIMO_EJERCICIOS = 2;

    /** Por arriba tampoco: veinte ejercicios en una hora no se hacen. */
    private static final int MAXIMO_EJERCICIOS = 8;

    /**
     * Cuanto se descansa segun el tiempo que hay.
     * <p>
     * Es la decision que faltaba. Con descansos de tres minutos, media hora de
     * torso daba para dos presses y ningun tiron: el tiempo se iba entero en
     * estar parado. Nadie entrena asi cuando tiene prisa; se acortan los
     * descansos y se baja una serie. Asi entran mas movimientos, que es de lo
     * que va una sesion express.
     */
    private record Ritmo(int seriesBasico, int descansoBasico, int descansoAccesorio) { }

    private Ritmo ritmoPara(int minutos) {
        if (minutos <= 30) return new Ritmo(3, 120, 60);
        if (minutos <= 45) return new Ritmo(4, 150, 75);
        return new Ritmo(4, 180, 90);
    }

    /**
     * Rellena el día con lo que quepa en el tiempo disponible.
     *
     * @param dia        el día al que se le añaden los ejercicios
     * @param zona       lo que se quiere entrenar ("Torso", "Pierna", "Full Body"…)
     * @param minutos    tiempo disponible
     * @param metricas   perfil del usuario, para las series y repeticiones; puede ser null
     */
    public void componer(RoutineDay dia, String zona, int minutos, UserMetrics metricas) {
        List<String> musculos = objetivosDelDia.paraNombreConReserva(zona);
        Map<String, List<Exercise>> catalogo = catalogoDe(musculos);
        if (catalogo.isEmpty()) {
            return;
        }

        String objetivo = metricas != null && metricas.getTrainingGoal() != null
                ? metricas.getTrainingGoal().toLowerCase(Locale.ROOT) : "hipertrofia";
        String experiencia = metricas != null && metricas.getTrainingExperience() != null
                ? metricas.getTrainingExperience().toLowerCase(Locale.ROOT) : "intermedio";

        int presupuesto = (int) (minutos * 60 * (1 - MARGEN));
        Ritmo ritmo = ritmoPara(minutos);

        List<Exercise> candidatos = ordenadosPorIdoneidad(catalogo, musculos);
        List<Exercise> elegidos = elegir(candidatos, musculos, presupuesto, objetivo, experiencia, ritmo);

        int orden = 0;
        for (Exercise ex : elegidos) {
            boolean comoBasico = scoring.esBasico(ex) && orden < 2;
            int[] sr = seriesYRepeticiones(objetivo, experiencia, comoBasico, ritmo);

            dia.getExercises().add(RoutineExercise.builder()
                    .routineDay(dia)
                    .exercise(ex)
                    .exerciseOrder(orden++)
                    .targetSets(sr[0])
                    .targetReps(sr[1] + "-" + sr[2])
                    .restSeconds(comoBasico ? ritmo.descansoBasico() : ritmo.descansoAccesorio())
                    .build());
        }
    }

    /**
     * Cuánto dura este ejercicio con esta prescripción, en segundos.
     * Es lo que se descuenta del presupuesto.
     */
    private int coste(int series, int descanso) {
        return series * (SEGUNDOS_POR_SERIE + descanso);
    }

    /**
     * Elige mientras quepa.
     * <p>
     * Primero un ejemplar de cada patrón exigible en la zona —para que media
     * hora de torso no salga con tres presses y ningún remo— y después se
     * rellena con lo mejor que quede, repartiendo entre músculos y sin repetir
     * el mismo movimiento con otro agarre.
     */
    private List<Exercise> elegir(List<Exercise> candidatos, List<String> zona,
                                  int presupuesto, String objetivo, String experiencia,
                                  Ritmo ritmo) {

        List<Exercise> seleccion = new ArrayList<>();
        Set<String> familias = new HashSet<>();
        Set<String> raices = new HashSet<>();
        Set<String> musculosCubiertos = new HashSet<>();
        int gastado = 0;

        // 1) Un ejemplar por patrón.
        //
        // Aquí la raíz se apunta pero no descarta: dos ejercicios que cubren
        // patrones distintos son movimientos distintos por definición. Con el
        // filtro activo, "press de banca" y "press militar" compartían la raíz
        // "pres" y un torso nunca llegaba a tener empuje horizontal y vertical
        // a la vez, que es justo lo que esta siembra promete.
        for (MovementPatternService.Patron p : patrones.exigiblesEn(zona)) {
            if (seleccion.size() >= MAXIMO_EJERCICIOS) break;

            for (Exercise e : candidatos) {
                if (!patrones.cumple(e, p)) continue;
                if (!familias.add(scoring.familia(e))) continue;
                raices.add(raiz(e));

                int c = costeDe(e, seleccion.size(), objetivo, experiencia, ritmo);
                if (gastado + c > presupuesto && seleccion.size() >= MINIMO_EJERCICIOS) break;

                seleccion.add(e);
                musculosCubiertos.add(e.getTargetMuscle());
                gastado += c;
                break;
            }
        }

        // 2) Relleno, repartiendo entre musculos que aun no se han tocado.
        for (boolean soloNuevos : new boolean[]{true, false}) {
            for (Exercise e : candidatos) {
                if (seleccion.size() >= MAXIMO_EJERCICIOS) break;
                if (seleccion.contains(e)) continue;
                if (soloNuevos && musculosCubiertos.contains(e.getTargetMuscle())) continue;
                if (!familias.add(scoring.familia(e))) continue;
                if (!raices.add(raiz(e))) continue;

                int c = costeDe(e, seleccion.size(), objetivo, experiencia, ritmo);
                // El minimo manda sobre el presupuesto: una sesion de un solo
                // ejercicio no es un entrenamiento, y prefiero pasarme cinco
                // minutos antes que devolver eso.
                if (gastado + c > presupuesto && seleccion.size() >= MINIMO_EJERCICIOS) continue;

                seleccion.add(e);
                musculosCubiertos.add(e.getTargetMuscle());
                gastado += c;
            }
        }

        // Los basicos primero, cuando queda energia.
        seleccion.sort(Comparator.comparing(scoring::esBasico).reversed());
        return seleccion;
    }

    /**
     * El movimiento, en una palabra: "fondos" y "fondo en banco" son lo mismo.
     * <p>
     * La familia de dos palabras que usa el generador no los distingue —"fondos"
     * frente a "fondo en"— y en una sesion corta de brazos salian los dos
     * seguidos. Aqui se corta mas fino a proposito: media hora da para cuatro
     * ejercicios, y gastar dos en el mismo movimiento es desperdiciar la mitad.
     * En una rutina semanal seria demasiado estricto; en una sesion suelta, no.
     */
    private String raiz(Exercise e) {
        String n = e.getName() == null ? "" : e.getName().toLowerCase(Locale.ROOT).trim();
        int corte = n.indexOf(' ');
        String primera = corte > 0 ? n.substring(0, corte) : n;
        return primera.endsWith("s") ? primera.substring(0, primera.length() - 1) : primera;
    }

    private int costeDe(Exercise e, int posicion, String objetivo, String experiencia, Ritmo ritmo) {
        boolean comoBasico = scoring.esBasico(e) && posicion < 2;
        int[] sr = seriesYRepeticiones(objetivo, experiencia, comoBasico, ritmo);
        return coste(sr[0], comoBasico ? ritmo.descansoBasico() : ritmo.descansoAccesorio());
    }

    /**
     * Todos los candidatos de la zona, del mejor al peor, con el desempate al
     * azar para que dos sesiones express seguidas no salgan idénticas.
     */
    private List<Exercise> ordenadosPorIdoneidad(Map<String, List<Exercise>> catalogo,
                                                 List<String> musculos) {
        List<Exercise> todos = new ArrayList<>();
        Set<java.util.UUID> vistos = new HashSet<>();
        for (String m : musculos) {
            for (Exercise e : catalogo.getOrDefault(m, List.of())) {
                if (vistos.add(e.getId())) todos.add(e);
            }
        }
        Collections.shuffle(todos);
        todos.sort(Comparator.comparingInt(scoring::puntuar).reversed());
        return todos;
    }

    private Map<String, List<Exercise>> catalogoDe(List<String> musculos) {
        Map<String, List<Exercise>> agrupado = new LinkedHashMap<>();
        for (Exercise e : exerciseRepository.findByTargetMuscleIn(musculos)) {
            agrupado.computeIfAbsent(e.getTargetMuscle(), k -> new ArrayList<>()).add(e);
        }
        return agrupado;
    }

    /**
     * Series y repeticiones. Más corto que el del generador semanal a propósito:
     * una sesión suelta no está dentro de una progresión, así que no tiene
     * sentido afinarla por edad ni por nivel de actividad.
     */
    private int[] seriesYRepeticiones(String objetivo, String experiencia, boolean basico,
                                      Ritmo ritmo) {
        int series = basico ? ritmo.seriesBasico() : 3;
        int min = basico ? 6 : 10;
        int max = basico ? 10 : 15;

        if (objetivo.contains("fuerza")) {
            min = basico ? 4 : 6;
            max = basico ? 6 : 10;
        } else if (objetivo.contains("resistencia") || objetivo.contains("perdida")
                || objetivo.contains("peso")) {
            series = 3;
            min = 12;
            max = 15;
        }

        if (experiencia.contains("principiante")) {
            series = Math.min(series, 3);
        }
        return new int[]{series, min, max};
    }
}
