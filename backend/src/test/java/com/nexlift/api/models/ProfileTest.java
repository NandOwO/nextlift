package com.nexlift.api.models;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class ProfileTest {

    /**
     * El fallo que motivó handleUnico: dos personas con el mismo nombre no
     * podían registrarse porque profiles.username es único. Con el id dentro,
     * dos "Carlos" tienen dos handles distintos.
     */
    @Test
    void dosPersonasConElMismoNombreTienenHandlesDistintos() {
        String uno = Profile.handleUnico(UUID.randomUUID(), "Carlos");
        String dos = Profile.handleUnico(UUID.randomUUID(), "Carlos");

        assertThat(uno).isNotEqualTo(dos);
        assertThat(uno).startsWith("carlos-");
        assertThat(dos).startsWith("carlos-");
    }

    @Test
    void esDeterministaParaElMismoUsuario() {
        UUID id = UUID.randomUUID();
        assertThat(Profile.handleUnico(id, "Ana")).isEqualTo(Profile.handleUnico(id, "Ana"));
    }

    @Test
    void quitaTildesEspaciosYSimbolos() {
        UUID id = UUID.fromString("3f8a2c10-0000-0000-0000-000000000000");
        assertThat(Profile.handleUnico(id, "José María O'Neil")).isEqualTo("jose-maria-o-neil-3f8a2c10");
    }

    @Test
    void unNombreVacioONuloNoRompe() {
        UUID id = UUID.fromString("3f8a2c10-0000-0000-0000-000000000000");
        assertThat(Profile.handleUnico(id, null)).isEqualTo("usuario-3f8a2c10");
        assertThat(Profile.handleUnico(id, "   ")).isEqualTo("usuario-3f8a2c10");
        assertThat(Profile.handleUnico(id, "!!!")).isEqualTo("usuario-3f8a2c10");
    }

    @Test
    void recortaLosNombresLargosSinDejarGuionColgando() {
        UUID id = UUID.fromString("3f8a2c10-0000-0000-0000-000000000000");
        // 24 caracteres justos caen en un guion: "maximiliano-alejandro-de" -> sin el guion final
        String handle = Profile.handleUnico(id, "Maximiliano Alejandro de la Torre");
        assertThat(handle).matches("[a-z0-9-]+-3f8a2c10");
        assertThat(handle).doesNotContain("--");
        assertThat(handle.length()).isLessThanOrEqualTo(24 + 1 + 8);
    }
}
