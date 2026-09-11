package com.nexlift.api.services;

import com.nexlift.api.dtos.ExerciseHistoryDto;
import com.nexlift.api.dtos.ExerciseHistoryPointDto;
import com.nexlift.api.dtos.MuscleVolumeDto;
import com.nexlift.api.dtos.PersonalRecordDto;
import com.nexlift.api.dtos.PlateauDto;
import com.nexlift.api.dtos.WeeklyVolumeDto;
import com.nexlift.api.exceptions.NotFoundException;
import com.nexlift.api.models.User;
import com.nexlift.api.repositories.AnalysisRepository;
import com.nexlift.api.repositories.ExerciseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Lee el histórico de series y saca de él las cosas que el usuario quiere saber:
 * cuánto ha mejorado, dónde se ha atascado y qué está entrenando de más o de menos.
 * <p>
 * Todo se calcula sobre la marcha a partir de {@code set_logs}. No hay tablas de
 * resumen que mantener sincronizadas: con los índices de la V2 y el volumen de
 * datos de una persona, las consultas son inmediatas.
 */
@Service
@RequiredArgsConstructor
public class AnalysisService {

    /** Sesiones seguidas sin mejorar a partir de las cuales se considera estancamiento. */
    private static final int SESIONES_PARA_ESTANCARSE = 3;

    /** Margen dentro del cual dos marcas se consideran iguales (1 %). */
    private static final double MARGEN_IGUALDAD = 0.01;

    private static final ZoneId ZONA = ZoneId.systemDefault();

    /**
     * Los catálogos traen 19 músculos objetivo y 40 secundarios, en inglés y con
     * granularidad desigual. El mapa de calor necesita un puñado de grupos con
     * los que se pueda pintar un cuerpo, así que aquí se normalizan.
     */
    private static final Map<String, String> GRUPOS = Map.ofEntries(
            Map.entry("pectorals", "pecho"),
            Map.entry("chest", "pecho"),
            Map.entry("serratus anterior", "pecho"),
            Map.entry("lats", "espalda"),
            Map.entry("upper back", "espalda"),
            Map.entry("spine", "espalda"),
            Map.entry("traps", "trapecio"),
            Map.entry("delts", "hombros"),
            Map.entry("shoulders", "hombros"),
            Map.entry("biceps", "biceps"),
            Map.entry("triceps", "triceps"),
            Map.entry("forearms", "antebrazos"),
            Map.entry("abs", "abdomen"),
            Map.entry("obliques", "abdomen"),
            Map.entry("quads", "cuadriceps"),
            Map.entry("quadriceps", "cuadriceps"),
            Map.entry("hamstrings", "isquios"),
            Map.entry("glutes", "gluteos"),
            Map.entry("calves", "gemelos"),
            Map.entry("adductors", "aductores"),
            Map.entry("abductors", "abductores"),
            Map.entry("cardiovascular system", "cardio"),
            Map.entry("levator scapulae", "cuello")
    );

    private final AnalysisRepository analysisRepository;
    private final ExerciseRepository exerciseRepository;

    // ---------------------------------------------------------------
    // Récords
    // ---------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<PersonalRecordDto> getRecords(User user) {
        List<PersonalRecordDto> records = new ArrayList<>();
        for (Object[] f : analysisRepository.mejoresMarcas(user.getId())) {
            records.add(new PersonalRecordDto(
                    (UUID) f[0],
                    (String) f[1],
                    aDouble(f[2]),
                    aInt(f[3]),
                    aDouble(f[4]),
                    LocalDate.parse((String) f[5])));
        }
        records.sort(Comparator.comparing(PersonalRecordDto::achievedOn).reversed());
        return records;
    }

    /**
     * ¿La serie que se acaba de registrar es la mejor marca de ese ejercicio?
     * <p>
     * Se consulta justo después de guardar para poder celebrarlo en el momento,
     * que es cuando significa algo. Un récord contado en el resumen final ya no
     * es una noticia, es una estadística.
     */
    @Transactional(readOnly = true)
    public boolean esRecord(User user, UUID exerciseId, UUID setLogId,
                            double pesoKg, int reps, boolean calentamiento) {
        // El calentamiento nunca cuenta, aunque mueva mucho peso: son pocas
        // repeticiones a proposito y la formula de Epley las sobreestima. La
        // consulta de records ya los excluye; esto mantiene la coherencia.
        if (calentamiento || pesoKg <= 0 || reps <= 0) {
            return false;
        }
        Double anterior = analysisRepository.mejorMarcaPrevia(user.getId(), exerciseId, setLogId);
        double actual = pesoKg * (1 + reps / 30.0);
        // Sin marca previa no hay récord que batir: es simplemente la primera vez.
        return anterior != null && actual > anterior;
    }

    // ---------------------------------------------------------------
    // Progresión de un ejercicio
    // ---------------------------------------------------------------

    @Transactional(readOnly = true)
    public ExerciseHistoryDto getExerciseHistory(User user, UUID exerciseId) {
        var ejercicio = exerciseRepository.findById(exerciseId)
                .orElseThrow(() -> new NotFoundException("Ejercicio no encontrado."));

        List<ExerciseHistoryPointDto> puntos = new ArrayList<>();
        for (Object[] f : analysisRepository.progresionDeEjercicio(user.getId(), exerciseId)) {
            puntos.add(new ExerciseHistoryPointDto(
                    LocalDate.parse((String) f[0]),
                    aDouble(f[1]),
                    aDouble(f[2]),
                    aDouble(f[3]),
                    aInt(f[4])));
        }

        PersonalRecordDto record = getRecords(user).stream()
                .filter(r -> r.exerciseId().equals(exerciseId))
                .findFirst()
                .orElse(null);

        return new ExerciseHistoryDto(exerciseId, ejercicio.getName(), record, puntos);
    }

    // ---------------------------------------------------------------
    // Volumen
    // ---------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<WeeklyVolumeDto> getWeeklyVolume(User user, int semanas) {
        Instant desde = LocalDate.now(ZONA)
                .minusWeeks(Math.max(1, semanas))
                .atStartOfDay(ZONA).toInstant();

        List<WeeklyVolumeDto> filas = new ArrayList<>();
        for (Object[] f : analysisRepository.volumenPorSemana(user.getId(), desde)) {
            filas.add(new WeeklyVolumeDto(
                    LocalDate.parse((String) f[0]),
                    aDouble(f[1]),
                    aInt(f[2])));
        }
        return filas;
    }

    /**
     * Volumen por grupo muscular, normalizado a 0-1 sobre el grupo más trabajado.
     * Esa intensidad relativa es lo que colorea el mapa: en valores absolutos, la
     * pierna siempre ganaría por el simple hecho de mover más kilos.
     */
    @Transactional(readOnly = true)
    public List<MuscleVolumeDto> getMuscleVolume(User user, int dias) {
        Instant desde = LocalDate.now(ZONA)
                .minusDays(Math.max(1, dias))
                .atStartOfDay(ZONA).toInstant();

        Map<String, double[]> porGrupo = new LinkedHashMap<>();  // grupo -> [volumen, series]
        for (Object[] f : analysisRepository.volumenPorMusculo(user.getId(), desde)) {
            String bruto = f[0] == null ? "" : ((String) f[0]).toLowerCase().trim();
            String grupo = GRUPOS.get(bruto);
            if (grupo == null || "cardio".equals(grupo)) {
                continue;  // sin sitio en el mapa corporal
            }
            double[] acum = porGrupo.computeIfAbsent(grupo, k -> new double[2]);
            acum[0] += aDouble(f[1]) == null ? 0 : aDouble(f[1]);
            acum[1] += aInt(f[2]) == null ? 0 : aInt(f[2]);
        }

        double maximo = porGrupo.values().stream().mapToDouble(v -> v[0]).max().orElse(0);

        List<MuscleVolumeDto> salida = new ArrayList<>();
        for (var e : porGrupo.entrySet()) {
            double vol = e.getValue()[0];
            salida.add(new MuscleVolumeDto(
                    e.getKey(),
                    Math.round(vol * 10) / 10.0,
                    (int) e.getValue()[1],
                    maximo > 0 ? Math.round(vol / maximo * 100) / 100.0 : 0.0));
        }
        salida.sort(Comparator.comparing(MuscleVolumeDto::volumeKg).reversed());
        return salida;
    }

    // ---------------------------------------------------------------
    // Estancamiento
    // ---------------------------------------------------------------

    /**
     * Un ejercicio está estancado si en las últimas sesiones no ha mejorado su
     * mejor marca. Se exige un mínimo de historial para no dar el aviso a la
     * segunda sesión, cuando lo normal es no haber progresado todavía.
     */
    @Transactional(readOnly = true)
    public List<PlateauDto> getPlateaus(User user) {
        // exerciseId -> marcas por sesión, de la más reciente a la más antigua
        Map<UUID, List<Double>> porEjercicio = new LinkedHashMap<>();
        Map<UUID, String> nombres = new LinkedHashMap<>();

        for (Object[] f : analysisRepository.marcasPorSesion(user.getId())) {
            UUID id = (UUID) f[0];
            nombres.putIfAbsent(id, (String) f[1]);
            porEjercicio.computeIfAbsent(id, k -> new ArrayList<>()).add(aDouble(f[3]));
        }

        List<PlateauDto> estancados = new ArrayList<>();
        for (var e : porEjercicio.entrySet()) {
            List<Double> marcas = e.getValue();
            if (marcas.size() < SESIONES_PARA_ESTANCARSE + 1) {
                continue;
            }

            double mejorHistorico = marcas.stream().mapToDouble(Double::doubleValue).max().orElse(0);
            double ultima = marcas.get(0);

            // Sesiones seguidas, desde la mas reciente hacia atras, que no han
            // llegado a igualar el mejor registro. En cuanto una lo iguala, se
            // corta: ahi no habia estancamiento.
            double umbral = mejorHistorico * (1 - MARGEN_IGUALDAD);
            int atascadas = 0;
            for (Double marca : marcas) {
                if (marca == null || marca >= umbral) {
                    break;
                }
                atascadas++;
            }

            if (atascadas >= SESIONES_PARA_ESTANCARSE) {
                estancados.add(new PlateauDto(
                        e.getKey(),
                        nombres.get(e.getKey()),
                        atascadas,
                        redondear(mejorHistorico),
                        redondear(ultima),
                        sugerencia(atascadas)));
            }
        }

        estancados.sort(Comparator.comparing(PlateauDto::sessionsStuck).reversed());
        return estancados;
    }

    private String sugerencia(int sesiones) {
        if (sesiones >= 6) {
            return "Llevas bastante tiempo sin progresar aquí. Prueba a bajar el peso un 10 % "
                 + "durante dos semanas y volver a subir, o cambia el ejercicio por una variante.";
        }
        if (sesiones >= 4) {
            return "Prueba a añadir una serie, o a bajar el peso y subir repeticiones "
                 + "durante un par de sesiones.";
        }
        return "Revisa descanso y sueño antes de tocar el entrenamiento: tres sesiones "
             + "sin subir es normal si vienes cansado.";
    }

    // ---------------------------------------------------------------
    // Conversión de tipos del driver
    // ---------------------------------------------------------------

    private static Double aDouble(Object v) {
        if (v == null) return null;
        if (v instanceof BigDecimal b) return b.doubleValue();
        if (v instanceof Number n) return n.doubleValue();
        return Double.valueOf(v.toString());
    }

    private static Integer aInt(Object v) {
        if (v == null) return null;
        if (v instanceof Number n) return n.intValue();
        return Integer.valueOf(v.toString());
    }

    private static Double redondear(double v) {
        return Math.round(v * 10) / 10.0;
    }

    /** Por si alguna consulta futura devuelve la marca de tiempo sin formatear. */
    static Optional<Instant> aInstant(Object v) {
        if (v instanceof Timestamp t) return Optional.of(t.toInstant());
        if (v instanceof Instant i) return Optional.of(i);
        return Optional.empty();
    }
}
