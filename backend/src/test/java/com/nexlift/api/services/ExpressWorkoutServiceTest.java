package com.nexlift.api.services;

import com.nexlift.api.models.Exercise;
import com.nexlift.api.models.RoutineDay;
import com.nexlift.api.models.RoutineExercise;
import com.nexlift.api.repositories.ExerciseRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * La sesión express compone un día con lo que cabe en el tiempo disponible.
 * El catálogo se simula: aquí lo que se prueba es el reparto, no la base.
 */
class ExpressWorkoutServiceTest {

    private final ExerciseRepository catalogo = mock(ExerciseRepository.class);
    private final DayTargetsService objetivos = new DayTargetsService();
    private final MovementPatternService patrones = new MovementPatternService();
    private final ExerciseScoringService scoring = new ExerciseScoringService();

    private final ExpressWorkoutService servicio =
            new ExpressWorkoutService(catalogo, objetivos, patrones, scoring);

    private static Exercise ej(String nombre, String musculo, String equipo) {
        // Con id: el servicio deduplica candidatos por id, y sin el todos
        // serian "el mismo" ejercicio y solo entraria el primero.
        return Exercise.builder().id(UUID.randomUUID()).name(nombre).targetMuscle(musculo)
                .equipment(equipo).bodyPart("upper").build();
    }

    /** Un catálogo pequeño pero con al menos un ejemplar de cada patrón del torso. */
    @BeforeEach
    void catalogoDeTorso() {
        when(catalogo.findByTargetMuscleIn(anyCollection())).thenReturn(List.of(
                ej("Press de banca con barra", "pectorals", "barbell"),
                ej("Press inclinado con mancuernas", "pectorals", "dumbbell"),
                ej("Aperturas con mancuernas", "pectorals", "dumbbell"),
                ej("Press militar con barra", "delts", "barbell"),
                ej("Elevaciones laterales", "delts", "dumbbell"),
                ej("Dominada", "lats", "body weight"),
                ej("Jalón al pecho", "lats", "cable"),
                ej("Remo con barra", "upper back", "barbell"),
                ej("Remo con mancuerna", "upper back", "dumbbell"),
                ej("Curl con barra", "biceps", "barbell"),
                ej("Extensión de tríceps en polea", "triceps", "cable"),
                ej("Fondos", "triceps", "body weight")
        ));
    }

    private RoutineDay componer(int minutos) {
        RoutineDay dia = RoutineDay.builder().name("Torso").exercises(new ArrayList<>()).build();
        servicio.componer(dia, "Torso", minutos, null);
        return dia;
    }

    @Test
    void nuncaDejaElDiaVacio() {
        // Este era el fallo original: la express creaba un día sin ejercicios
        // y se entraba a una pantalla de entrenamiento en blanco.
        assertThat(componer(30).getExercises()).isNotEmpty();
    }

    @Test
    void cadaEjercicioLlevaUnaPrescripcionCompleta() {
        for (RoutineExercise re : componer(45).getExercises()) {
            assertThat(re.getTargetSets()).isGreaterThanOrEqualTo(2);
            assertThat(re.getTargetReps()).matches("\\d+-\\d+");
            assertThat(re.getRestSeconds()).isGreaterThan(0);
        }
    }

    @Test
    void conMasTiempoCabenMasEjercicios() {
        int corto = componer(20).getExercises().size();
        int largo = componer(75).getExercises().size();
        assertThat(largo).isGreaterThan(corto);
    }

    /**
     * Lo que distingue una sesión de una lista: en un torso tiene que haber
     * un empuje y un tirón, y no cinco variantes de press. Se siembra un
     * ejemplar de cada patrón exigible antes de rellenar con el resto.
     */
    @Test
    void cubreLosPatronesDeMovimientoDeLaZona() {
        List<Exercise> elegidos = componer(60).getExercises().stream()
                .map(RoutineExercise::getExercise).toList();
        List<String> zona = objetivos.paraNombreConReserva("Torso");

        for (MovementPatternService.Patron p : patrones.exigiblesEn(zona)) {
            assertThat(patrones.falta(elegidos, p))
                    .as("falta el patrón %s", p.nombre())
                    .isFalse();
        }
    }

    @Test
    void noRepiteLaMismaFamiliaDeEjercicio() {
        List<String> familias = componer(60).getExercises().stream()
                .map(re -> scoring.familia(re.getExercise())).toList();
        assertThat(familias).doesNotHaveDuplicates();
    }

    @Test
    void losBasicosVanPrimeroYDescansanMas() {
        List<RoutineExercise> lista = componer(60).getExercises();
        assertThat(scoring.esBasico(lista.get(0).getExercise())).isTrue();
        int descansoPrimero = lista.get(0).getRestSeconds();
        int descansoUltimo = lista.get(lista.size() - 1).getRestSeconds();
        assertThat(descansoPrimero).isGreaterThanOrEqualTo(descansoUltimo);
    }
}
