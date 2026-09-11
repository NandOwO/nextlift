package com.nexlift.api.services;

import com.nexlift.api.models.Exercise;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ExerciseScoringServiceTest {

    private final ExerciseScoringService scoring = new ExerciseScoringService();

    private static Exercise ej(String nombre, String musculo, String equipo) {
        return Exercise.builder().name(nombre).targetMuscle(musculo).equipment(equipo).build();
    }

    /**
     * El fallo original: "remo erguido" lleva la palabra remo pero trabaja el
     * hombro. Colarlo como básico llenaba un día de empuje de remos erguidos.
     */
    @Test
    void unBasicoDependeDelMusculoNoSoloDelNombre() {
        assertThat(scoring.esBasico(ej("Remo con barra", "upper back", "barbell"))).isTrue();
        assertThat(scoring.esBasico(ej("Remo erguido con barra", "delts", "barbell"))).isFalse();
        assertThat(scoring.esBasico(ej("Dominada", "lats", "body weight"))).isTrue();
    }

    @Test
    void unBasicoConBarraPuntuaMasQueUnaVarianteRara() {
        int basico = scoring.puntuar(ej("Press de banca con barra", "pectorals", "barbell"));
        int raro = scoring.puntuar(ej("Press a un brazo con balón de ejercicio", "pectorals", "stability ball"));
        assertThat(basico).isGreaterThan(raro);
    }

    /**
     * 187 de los 1324 nombres del catálogo están cortados ("Press inclinado
     * con"). Se detectan por la última palabra, quitando antes cualquier
     * paréntesis: "(cage)" al final escondía el corte.
     */
    @Test
    void penalizaLosNombresCortados() {
        int entero = scoring.puntuar(ej("Press inclinado con mancuernas", "pectorals", "dumbbell"));
        int cortado = scoring.puntuar(ej("Press inclinado con", "pectorals", "dumbbell"));
        int cortadoConParentesis = scoring.puntuar(ej("Press inclinado con (cage)", "pectorals", "dumbbell"));

        assertThat(cortado).isLessThan(entero);
        assertThat(cortadoConParentesis).isLessThan(entero);
    }

    /**
     * La familia son las dos primeras palabras sin paréntesis: sirve para no
     * meter "remo erguido con barra" y "remo erguido con barra (v. 2)" en el
     * mismo día.
     */
    @Test
    void laFamiliaIgnoraVersionesYParentesis() {
        assertThat(scoring.familia(ej("Remo erguido con barra (v. 2)", "delts", "barbell")))
                .isEqualTo(scoring.familia(ej("Remo erguido con barra", "delts", "barbell")));
        assertThat(scoring.familia(ej("Press de banca", "pectorals", "barbell")))
                .isNotEqualTo(scoring.familia(ej("Press militar", "delts", "barbell")));
    }
}
