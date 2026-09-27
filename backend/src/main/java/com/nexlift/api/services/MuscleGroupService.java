package com.nexlift.api.services;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Traduce los músculos del catálogo a los grupos con los que se puede pintar
 * un cuerpo.
 * <p>
 * El catálogo trae dos vocabularios distintos en inglés: 19 nombres en
 * {@code target} ("pectorals", "delts") y 40 en {@code secondary_muscles}
 * ("chest", "deltoids", "rear deltoids"), con granularidad desigual y varios
 * sinónimos del mismo músculo. La silueta del mapa de calor tiene quince
 * zonas. Aquí se hace la reducción, una sola vez.
 * <p>
 * Estaba dentro de {@code AnalysisService} y cubría 23 de los 40 secundarios,
 * porque solo se usaba para el mapa de calor, que parte de {@code target}. Al
 * sacar también los secundarios a la ficha del ejercicio hacía falta el
 * vocabulario entero, y tener dos mapas del mismo dominio es garantía de que
 * un día dejen de coincidir.
 */
@Service
public class MuscleGroupService {

    private static final Map<String, String> GRUPOS = Map.ofEntries(
            // Pecho
            Map.entry("pectorals", "pecho"),
            Map.entry("chest", "pecho"),
            Map.entry("upper chest", "pecho"),
            Map.entry("serratus anterior", "pecho"),

            // Espalda
            Map.entry("lats", "espalda"),
            Map.entry("latissimus dorsi", "espalda"),
            Map.entry("upper back", "espalda"),
            Map.entry("lower back", "espalda"),
            Map.entry("back", "espalda"),
            Map.entry("rhomboids", "espalda"),
            Map.entry("spine", "espalda"),

            Map.entry("traps", "trapecio"),
            Map.entry("trapezius", "trapecio"),

            // Hombro. El manguito rotador no es deltoides, pero en una silueta
            // de quince zonas cae donde la gente lo busca.
            Map.entry("delts", "hombros"),
            Map.entry("shoulders", "hombros"),
            Map.entry("deltoids", "hombros"),
            Map.entry("rear deltoids", "hombros"),
            Map.entry("rotator cuff", "hombros"),

            // Brazo. El braquial va con el bíceps: comparte función y sitio.
            Map.entry("biceps", "biceps"),
            Map.entry("brachialis", "biceps"),
            Map.entry("triceps", "triceps"),

            // Antebrazo y agarre: todo lo que se trabaja sujetando la barra.
            Map.entry("forearms", "antebrazos"),
            Map.entry("wrist extensors", "antebrazos"),
            Map.entry("wrist flexors", "antebrazos"),
            Map.entry("wrists", "antebrazos"),
            Map.entry("grip muscles", "antebrazos"),
            Map.entry("hands", "antebrazos"),

            // Tronco
            Map.entry("abs", "abdomen"),
            Map.entry("abdominals", "abdomen"),
            Map.entry("lower abs", "abdomen"),
            Map.entry("obliques", "abdomen"),
            Map.entry("core", "abdomen"),

            // Pierna
            Map.entry("quads", "cuadriceps"),
            Map.entry("quadriceps", "cuadriceps"),
            Map.entry("hamstrings", "isquios"),
            Map.entry("glutes", "gluteos"),
            Map.entry("calves", "gemelos"),
            Map.entry("soleus", "gemelos"),
            // El tibial anterior está delante y el gemelo detrás, pero la
            // silueta no distingue dentro de la pantorrilla.
            Map.entry("shins", "gemelos"),

            Map.entry("adductors", "aductores"),
            Map.entry("inner thighs", "aductores"),
            Map.entry("groin", "aductores"),
            Map.entry("hip flexors", "aductores"),
            Map.entry("abductors", "abductores"),

            Map.entry("levator scapulae", "cuello"),
            Map.entry("sternocleidomastoid", "cuello"),

            Map.entry("cardiovascular system", "cardio")

            // Deliberadamente fuera: "ankles", "ankle stabilizers", "feet".
            // No hay zona para ellos en la silueta y pintarlos en la pierna
            // diría algo que no es.
    );

    /** El grupo de un músculo del catálogo, o {@code null} si no tiene zona. */
    public String grupoDe(String musculo) {
        if (musculo == null) return null;
        return GRUPOS.get(musculo.trim().toLowerCase(Locale.ROOT));
    }

    /**
     * Los grupos de una lista de músculos, sin repetir y en el mismo orden.
     * <p>
     * La deduplicación importa: "deltoids" y "rear deltoids" en el mismo
     * ejercicio son dos entradas del catálogo y un solo hombro en la silueta.
     */
    public List<String> gruposDe(List<String> musculos) {
        if (musculos == null || musculos.isEmpty()) return List.of();

        var grupos = new LinkedHashSet<String>();
        for (String m : musculos) {
            String g = grupoDe(m);
            if (g != null) grupos.add(g);
        }
        return new ArrayList<>(grupos);
    }
}
