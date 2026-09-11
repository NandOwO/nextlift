package com.nexlift.api.services;

import com.nexlift.api.models.Exercise;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Los patrones de movimiento que sostienen un día de entrenamiento.
 * <p>
 * Un patrón es una forma de mover el cuerpo, no un músculo. Un día puede cubrir
 * todos los músculos de su zona y seguir estando cojo: cinco ejercicios de pecho
 * tocan el pectoral desde cinco ángulos y ninguno enseña a empujar por encima de
 * la cabeza.
 * <p>
 * Vive aquí y no dentro del recomendador porque el generador necesita
 * exactamente la misma lista. Mientras solo la tuvo el recomendador, el
 * generador producía días de Torso sin un solo remo y el recomendador se lo
 * reprochaba después: dos partes de la misma app discutiendo por escrito.
 */
@Service
public class MovementPatternService {

    private static final List<String> EMPUJE = List.of("pectorals", "delts", "triceps");
    private static final List<String> TIRON  = List.of("lats", "upper back", "traps", "biceps");
    private static final List<String> PIERNA = List.of("quads", "hamstrings", "glutes", "calves");

    /**
     * @param clave    identificador estable
     * @param nombre   como se nombra en un mensaje al usuario
     * @param claves   fragmentos de nombre que identifican el movimiento
     * @param musculos zona en la que este patron es exigible
     */
    public record Patron(String clave, String nombre, List<String> claves, List<String> musculos) { }

    private static final List<Patron> PATRONES = List.of(
            new Patron("empuje_horizontal", "un empuje horizontal (press de banca, fondos)",
                    List.of("press de banca", "press banca", "press inclinado", "press declinado",
                            "press de pecho", "flexion", "flexión", "fondo", "bench press",
                            "push up", "push-up", "dip", "chest press"),
                    EMPUJE),

            new Patron("empuje_vertical", "un empuje vertical (press militar)",
                    List.of("press militar", "press de hombro", "press sobre la cabeza",
                            "press arnold", "overhead press", "shoulder press", "military press"),
                    EMPUJE),

            new Patron("tiron_vertical", "un tirón vertical (dominadas, jalón)",
                    List.of("dominada", "jalon", "jalón", "pull up", "pull-up", "chin up",
                            "lat pulldown", "pulldown"),
                    TIRON),

            new Patron("tiron_horizontal", "un tirón horizontal (remo)",
                    List.of("remo", "row"),
                    TIRON),

            new Patron("rodilla", "un movimiento de rodilla (sentadilla, prensa)",
                    List.of("sentadilla", "prensa", "zancada", "squat", "leg press",
                            "lunge", "hack", "step up", "subida al cajon", "subida al cajón"),
                    PIERNA),

            new Patron("cadera", "un movimiento de cadera (peso muerto, hip thrust)",
                    List.of("peso muerto", "hip thrust", "buenos dias", "buenos días",
                            "deadlift", "good morning", "puente de gluteo", "puente de glúteo",
                            "empuje de cadera"),
                    PIERNA)
    );

    /** Los patrones exigibles a un día que entrena estos músculos. */
    public List<Patron> exigiblesEn(List<String> zona) {
        List<Patron> salida = new ArrayList<>();
        for (Patron p : PATRONES) {
            if (zona.stream().anyMatch(p.musculos()::contains)) {
                salida.add(p);
            }
        }
        return salida;
    }

    /** ¿Este ejercicio es un ejemplar de ese patrón? */
    public boolean cumple(Exercise e, Patron p) {
        String nombre = e.getName() == null ? "" : e.getName().toLowerCase(Locale.ROOT);
        return p.claves().stream().anyMatch(nombre::contains);
    }

    /** ¿Ninguno de estos ejercicios cubre el patrón? */
    public boolean falta(List<Exercise> ejercicios, Patron p) {
        return ejercicios.stream().noneMatch(e -> cumple(e, p));
    }
}
