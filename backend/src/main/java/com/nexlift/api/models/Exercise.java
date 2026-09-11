package com.nexlift.api.models;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "exercises")
public class Exercise {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "name_es")
    private String name;

    /** Musculo objetivo fino: "pectorals", "lats", "quads". Lo usa el generador de rutinas. */
    @Column(name = "target")
    private String targetMuscle;

    /**
     * Grupo corporal grueso: "chest", "back", "upper legs". Es la taxonomia que
     * usa el filtro del selector de ejercicios, que hasta ahora recibia
     * targetMuscle por error y por eso no encontraba nada nunca.
     */
    @Column(name = "body_part")
    private String bodyPart;

    @Column
    private String equipment; // e.g. "Mancuernas", "Barra", "Máquina"

    @Column(name = "gif_url", length = 500)
    private String imageUrl; // Optional icon or image
}
