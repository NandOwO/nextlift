package com.nexlift.api.services;

import com.nexlift.api.models.Exercise;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Decide si un ejercicio merece entrar en una rutina, y con qué prioridad.
 * <p>
 * Existe porque el catálogo tiene 1.324 ejercicios y la inmensa mayoría son
 * variantes raras: "Aperturas a un brazo en balón de ejercicio en polea",
 * "Press a un brazo inverso con mancuernas agarre". El generador antiguo
 * barajaba la lista y cogía los primeros, así que un día de torso podía salir
 * sin un solo press ni un solo remo. Aquí se puntúan y se eligen los mejores.
 * <p>
 * Lo usan tanto el generador de rutinas como el recomendador de ejercicios.
 */
@Service
public class ExerciseScoringService {

    /**
     * Un básico es un movimiento multiarticular, pero el nombre por sí solo no
     * basta para reconocerlo: "remo erguido" lleva la palabra remo y trabaja el
     * hombro, no la espalda, y "dominada de bíceps" es un curl con otro nombre.
     * Colar esos como básicos llenaba un día de empuje de remos al erguido.
     * <p>
     * Por eso cada palabra clave va con los músculos donde ese movimiento es
     * realmente el básico que se espera.
     */
    private record Basico(String clave, Set<String> musculos) { }

    private static final Set<String> PECHO_TRICEPS = Set.of("pectorals", "triceps");
    private static final Set<String> HOMBRO        = Set.of("delts", "triceps");
    private static final Set<String> ESPALDA       = Set.of("lats", "upper back", "traps");
    private static final Set<String> PIERNA        = Set.of("quads", "glutes");
    private static final Set<String> CADENA        = Set.of("hamstrings", "glutes", "spine", "upper back", "lats");

    private static final List<Basico> BASICOS = List.of(
            // Empuje horizontal
            new Basico("press de banca", PECHO_TRICEPS),
            new Basico("press banca", PECHO_TRICEPS),
            new Basico("press inclinado", Set.of("pectorals", "triceps", "delts")),
            new Basico("press declinado", PECHO_TRICEPS),
            new Basico("press de pecho", PECHO_TRICEPS),
            new Basico("bench press", PECHO_TRICEPS),
            new Basico("fondo", PECHO_TRICEPS),
            new Basico("dip", PECHO_TRICEPS),

            // Empuje vertical
            new Basico("press militar", HOMBRO),
            new Basico("press de hombro", HOMBRO),
            new Basico("press sobre la cabeza", HOMBRO),
            new Basico("overhead press", HOMBRO),
            new Basico("military press", HOMBRO),

            // Tirón
            new Basico("remo", ESPALDA),
            new Basico("row", ESPALDA),
            new Basico("dominada", Set.of("lats", "upper back")),
            new Basico("pull up", Set.of("lats", "upper back")),
            new Basico("pull-up", Set.of("lats", "upper back")),
            new Basico("chin up", Set.of("lats", "upper back")),
            new Basico("jalon", Set.of("lats", "upper back")),
            new Basico("jalón", Set.of("lats", "upper back")),

            // Rodilla
            new Basico("sentadilla", PIERNA),
            new Basico("squat", PIERNA),
            new Basico("prensa", PIERNA),
            new Basico("leg press", PIERNA),
            new Basico("zancada", PIERNA),
            new Basico("lunge", PIERNA),

            // Cadera
            new Basico("peso muerto", CADENA),
            new Basico("deadlift", CADENA),
            new Basico("hip thrust", Set.of("glutes", "hamstrings")),
            new Basico("empuje de cadera", Set.of("glutes", "hamstrings"))
    );

    /** Material de gimnasio corriente. Lo demás suele ser de fisioterapia o de nicho. */
    private static final Set<String> EQUIPO_PRINCIPAL = Set.of(
            "barbell", "dumbbell", "body weight", "cable", "leverage machine",
            "smith machine", "ez barbell", "weighted"
    );

    private static final Set<String> EQUIPO_SECUNDARIO = Set.of(
            "stability ball", "band", "resistance band", "medicine ball",
            "bosu ball", "roller", "wheel roller", "sled machine", "tire",
            "rope", "hammer", "trap bar", "olympic barbell"
    );

    /**
     * Fragmentos que delatan una variante de nicho, un calentamiento o un
     * ejercicio pliométrico. No son malos, pero no es lo que uno espera
     * encontrarse en una rutina de gimnasio generada automáticamente.
     */
    private static final List<String> PENALIZADOS = List.of(
            "a un brazo", "a una pierna", "isometrico", "isométrico",
            "balon de ejercicio", "balón de ejercicio", "inverso",
            "asistid", "con banda", "sentado en el suelo",
            "tumbado boca abajo en", "con toalla", "version", "versión",
            "alternativo", "salto", "jump", "circles", "circulo", "círculo",
            "estiramiento", "stretch", "movilidad", "calentamiento",
            "rotacion", "rotación", "explosiv", "plyo", "envion", "envión",
            "arranque", "arrancada", "cargada", "clean", "snatch"
    );

    /**
     * Nombres del catalogo que quedaron cortados en la traduccion y terminan en
     * preposicion: "Fondo en banco en el suelo en", "Fondo de triceps en bancos
     * entre". El ejercicio existe, pero el nombre no se puede leer, asi que se
     * prefiere cualquier otro que diga lo mismo entero.
     */
    private static final Set<String> COLAS_ROTAS = Set.of(
            "en", "entre", "con", "de", "a", "para", "sobre", "por", "y", "el", "la"
    );

    /** Longitud a partir de la cual un nombre empieza a oler a variante rara. */
    private static final int LONGITUD_COMODA = 28;

    /**
     * Puntuación de idoneidad. Más alto es mejor candidato.
     * <p>
     * No pretende medir la calidad del ejercicio en abstracto: mide cuánto
     * encaja en una rutina generada automáticamente para alguien que no lo ha
     * pedido específicamente.
     */
    public int puntuar(Exercise ejercicio) {
        String nombre = nombreNormalizado(ejercicio);
        String equipo = equipo(ejercicio);
        int puntos = 0;

        if (esBasico(ejercicio)) {
            puntos += 6;
        }

        if ("barbell".equals(equipo) || "dumbbell".equals(equipo)) {
            puntos += 3;
        } else if ("body weight".equals(equipo)) {
            puntos += 2;
        } else if (EQUIPO_PRINCIPAL.contains(equipo)) {
            puntos += 1;
        } else if (EQUIPO_SECUNDARIO.contains(equipo)) {
            puntos -= 3;
        }

        // Los nombres largos casi siempre describen una variante concreta.
        int exceso = Math.max(0, nombre.length() - LONGITUD_COMODA);
        puntos -= exceso / 12;

        for (String malo : PENALIZADOS) {
            if (nombre.contains(malo)) {
                puntos -= 3;
                break;  // una penalización basta; no se acumulan
            }
        }

        if (terminaCortado(nombre)) {
            puntos -= 4;
        }

        return puntos;
    }

    /** ¿Es un movimiento multiarticular de los que sostienen una rutina? */
    public boolean esBasico(Exercise ejercicio) {
        String nombre = nombreNormalizado(ejercicio);
        String musculo = musculo(ejercicio);

        for (Basico b : BASICOS) {
            if (nombre.contains(b.clave()) && b.musculos().contains(musculo)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Descanso recomendado. Un básico pesado necesita bastante más que un curl,
     * y decidirlo por el tipo de movimiento es más fiable que por una lista de
     * palabras sueltas.
     */
    public int descansoSegundos(Exercise ejercicio) {
        return esBasico(ejercicio) ? 180 : 90;
    }

    /**
     * Nombre de la familia del movimiento, para no repetir lo mismo con otro
     * agarre. "Remo erguido con barra", "Remo erguido con mancuernas" y "Remo
     * erguido con barra (v. 2)" son la misma familia: "remo erguido".
     * <p>
     * Sin esto un día de empuje salía con tres remos al erguido seguidos.
     */
    public String familia(Exercise ejercicio) {
        String nombre = nombreNormalizado(ejercicio)
                .replaceAll("\\(.*?\\)", " ")   // "(v. 2)", "(hammer)", "(elbow)"
                .replaceAll("\\s+", " ")
                .trim();

        String[] palabras = nombre.split(" ");
        int cuantas = Math.min(2, palabras.length);
        return String.join(" ", java.util.Arrays.copyOfRange(palabras, 0, cuantas));
    }

    private boolean terminaCortado(String nombre) {
        // Sin quitar el parentesis, "Dominada fondo de pecho en (cage)" pasaba
        // el filtro: la ultima palabra era "(cage)" y no la preposicion suelta.
        String limpio = nombre.replaceAll("\\(.*?\\)", " ").replaceAll("\\s+", " ").trim();
        int corte = limpio.lastIndexOf(' ');
        return corte > 0 && COLAS_ROTAS.contains(limpio.substring(corte + 1));
    }

    private String nombreNormalizado(Exercise e) {
        String n = e.getName();
        return n == null ? "" : n.toLowerCase(Locale.ROOT).trim();
    }

    private String musculo(Exercise e) {
        String m = e.getTargetMuscle();
        return m == null ? "" : m.toLowerCase(Locale.ROOT).trim();
    }

    private String equipo(Exercise e) {
        String q = e.getEquipment();
        return q == null ? "" : q.toLowerCase(Locale.ROOT).trim();
    }
}
