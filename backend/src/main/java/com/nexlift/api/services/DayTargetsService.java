package com.nexlift.api.services;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Qué músculos le tocan a un día según su nombre.
 * <p>
 * Vivía dentro del generador, y esa fue la causa de un desacuerdo que se veía
 * en pantalla: el generador componía un día "Torso" con cinco músculos, y el
 * recomendador —que deducía la zona a partir de los ejercicios y la expandía a
 * toda la familia— contaba siete y se quejaba siempre de los dos que sobraban.
 * Un día recién generado nunca podía estar bien.
 * <p>
 * Con el mapa compartido los dos hablan del mismo día.
 */
@Service
public class DayTargetsService {

    /**
     * Los músculos de un día cuyo nombre reconocemos.
     * <p>
     * Devuelve vacío cuando el nombre no dice nada ("Lunes", "Día duro"): ahí
     * hay que mirar los ejercicios, porque el título no es una fuente fiable en
     * cuanto alguien renombra sus días.
     */
    public Optional<List<String>> paraNombre(String nombreDia) {
        if (nombreDia == null) {
            return Optional.empty();
        }
        String lower = nombreDia.toLowerCase(Locale.ROOT);

        if (lower.contains("empuje")) return Optional.of(List.of("pectorals", "delts", "triceps"));
        if (lower.contains("jalón") || lower.contains("jalon")) return Optional.of(List.of("lats", "upper back", "biceps"));
        if (lower.contains("pierna y hombros")) return Optional.of(List.of("quads", "hamstrings", "delts"));
        if (lower.contains("pierna")) return Optional.of(List.of("quads", "hamstrings", "glutes", "calves"));
        if (lower.contains("torso")) return Optional.of(List.of("pectorals", "lats", "upper back", "delts", "triceps", "biceps"));
        if (lower.contains("full body")) return Optional.of(List.of("pectorals", "lats", "delts", "quads", "hamstrings"));

        // Arnold
        if (lower.contains("pecho y espalda")) return Optional.of(List.of("pectorals", "lats", "upper back"));
        if (lower.contains("hombros y brazos")) return Optional.of(List.of("delts", "biceps", "triceps"));

        // Bro
        if (lower.contains("pecho y tríceps") || lower.contains("pecho y triceps")) return Optional.of(List.of("pectorals", "triceps"));
        if (lower.contains("espalda y bíceps") || lower.contains("espalda y biceps")) return Optional.of(List.of("lats", "upper back", "biceps"));

        /*
         * Zonas sueltas. Van las ultimas a proposito: "pecho y espalda" tiene
         * que reconocerse antes que "pecho", o un dia de Arnold acabaria
         * entrenando solo pectoral.
         */
        if (lower.contains("pecho")) return Optional.of(List.of("pectorals", "triceps"));
        if (lower.contains("espalda")) return Optional.of(List.of("lats", "upper back", "biceps"));
        if (lower.contains("hombro")) return Optional.of(List.of("delts", "triceps"));
        if (lower.contains("brazo")) return Optional.of(List.of("biceps", "triceps", "forearms"));
        if (lower.contains("gluteo") || lower.contains("glúteo")) return Optional.of(List.of("glutes", "hamstrings"));
        if (lower.contains("abdomen") || lower.contains("core")) return Optional.of(List.of("abs", "obliques"));

        return Optional.empty();
    }

    /** Igual que {@link #paraNombre}, pero con un reparto genérico si no se reconoce. */
    public List<String> paraNombreConReserva(String nombreDia) {
        return paraNombre(nombreDia)
                .orElse(List.of("pectorals", "lats", "delts", "quads"));
    }
}
