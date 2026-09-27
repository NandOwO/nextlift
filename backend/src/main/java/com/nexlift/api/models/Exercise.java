package com.nexlift.api.models;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import lombok.*;

import java.util.List;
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

    /**
     * Cómo se hace, en castellano. Las 1324 filas del catálogo lo traen y
     * hasta ahora no salía de la base: la columna existía sin mapear.
     * <p>
     * No viaja en el listado del catálogo, solo en la ficha de un ejercicio.
     * Son 515 caracteres de media: multiplicado por 1324 serían 680 kB de más
     * en cada carga del catálogo, y casi nadie lee las instrucciones de 1324
     * ejercicios a la vez.
     */
    @Column(name = "instructions_es", columnDefinition = "text")
    private String instructions;

    /**
     * Músculos que también participan, en el vocabulario del catálogo
     * ("shoulders", "rear deltoids"). {@link com.nexlift.api.services.MuscleGroupService}
     * los reduce a las zonas de la silueta.
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "secondary_muscles", columnDefinition = "jsonb")
    private List<String> secondaryMuscles;
}
