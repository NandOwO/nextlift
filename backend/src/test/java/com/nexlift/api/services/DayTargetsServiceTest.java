package com.nexlift.api.services;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DayTargetsServiceTest {

    private final DayTargetsService servicio = new DayTargetsService();

    /**
     * El orden de las reglas importa: "pecho y espalda" tiene que ganar a
     * "pecho". Si no, un día de Arnold acababa siendo solo pecho y tríceps y
     * el recomendador se quejaba de que faltaba un remo en un día que sí lo
     * pedía.
     */
    @Test
    void pechoYEspaldaNoSeConfundeConSoloPecho() {
        assertThat(servicio.paraNombre("Día 1 - Pecho y espalda")).hasValueSatisfying(m -> {
            assertThat(m).contains("pectorals", "lats");
            assertThat(m).doesNotContain("triceps");
        });
        assertThat(servicio.paraNombre("Pecho")).hasValueSatisfying(m ->
                assertThat(m).contains("pectorals", "triceps").doesNotContain("lats"));
    }

    @Test
    void torsoIncluyeLaEspaldaAlta() {
        // Sin "upper back" el generador podía sacar un torso sin ningún remo.
        assertThat(servicio.paraNombre("Torso")).hasValueSatisfying(m ->
                assertThat(m).contains("upper back", "lats", "pectorals"));
    }

    @Test
    void noDistingueMayusculasNiTildes() {
        assertThat(servicio.paraNombre("PIERNA")).isPresent();
        assertThat(servicio.paraNombre("Día de Empuje")).isPresent();
    }

    @Test
    void unNombreQueNoDiceNadaDevuelveVacio() {
        assertThat(servicio.paraNombre("Día 3")).isEmpty();
        assertThat(servicio.paraNombre(null)).isEmpty();
    }

    @Test
    void conReservaNuncaDevuelveUnaListaVacia() {
        assertThat(servicio.paraNombreConReserva("Día 3")).isNotEmpty();
    }
}
