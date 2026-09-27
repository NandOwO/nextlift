package com.nexlift.api.dtos;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

/**
 * La ficha de un ejercicio: cómo se hace y qué trabaja.
 * <p>
 * Aparte de {@link ExerciseDto} a propósito. Ese va en el listado del catálogo
 * —1324 de golpe— y tiene que ser ligero; este solo se pide al abrir uno.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExerciseDetailDto {

    private UUID id;
    private String name;
    private String equipment;
    private String imageUrl;

    /** Zona principal, ya reducida a las de la silueta ("pecho", "espalda"). */
    private String primaryGroup;

    /** Las que también participan, sin repetir y sin incluir la principal. */
    private List<String> secondaryGroups;

    /** Las instrucciones partidas en pasos. Vacía si el catálogo no trae texto. */
    private List<String> steps;
}
