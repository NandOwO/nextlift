package com.nexlift.api.security;

import tools.jackson.databind.ObjectMapper;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Límite de intentos en login y registro, por dirección IP.
 * <p>
 * Sin esto, {@code /api/auth/login} aceptaba intentos sin fin: con una lista
 * de contraseñas habituales y un bucle, una cuenta con contraseña floja caía
 * en minutos. El resto de la API no lo necesita porque ya exige un token
 * válido, y conseguir uno pasa por aquí.
 * <p>
 * Los cupos son por IP y no por cuenta a propósito: por cuenta, un atacante
 * podría bloquear el acceso a cualquiera solo con fallar su contraseña a
 * propósito. Por IP, lo que se frena es al que insiste.
 * <p>
 * El estado vive en memoria. Es suficiente para una sola instancia, que es
 * lo que hay; con varias haría falta compartirlo (Redis) y no estamos ahí.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE) // antes que Spring Security: rechazar barato
@RequiredArgsConstructor
public class RateLimitFilter extends OncePerRequestFilter {

    private final ObjectMapper objectMapper;

    /**
     * Dos ventanas: la corta frena las ráfagas, la larga frena la paciencia.
     * <p>
     * Los números no son más bajos a propósito. En móvil, muchas personas
     * comparten la IP pública (CGNAT de la operadora), así que un cupo muy
     * estricto bloquearía a los vecinos de alguien que solo escribe mal su
     * contraseña. Sesenta intentos por hora y por IP siguen siendo inútiles
     * para adivinar nada.
     */
    private static final Map<String, Cupo> CUPOS = Map.of(
            "/api/auth/login",    new Cupo(10, Duration.ofMinutes(1), 60, Duration.ofHours(1)),
            "/api/auth/register", new Cupo(10, Duration.ofMinutes(1), 30, Duration.ofHours(1))
    );

    private record Cupo(long rafaga, Duration ventanaCorta, long sostenido, Duration ventanaLarga) {
        Bucket nuevoCubo() {
            return Bucket.builder()
                    .addLimit(Bandwidth.builder().capacity(rafaga).refillIntervally(rafaga, ventanaCorta).build())
                    .addLimit(Bandwidth.builder().capacity(sostenido).refillIntervally(sostenido, ventanaLarga).build())
                    .build();
        }
    }

    /** Un cubo por IP y ruta, con la última vez que se usó para poder limpiar. */
    private record Entrada(Bucket cubo, Instant ultimoUso) { }

    private final ConcurrentHashMap<String, Entrada> cubos = new ConcurrentHashMap<>();

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equalsIgnoreCase(request.getMethod()) || !CUPOS.containsKey(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String ruta = request.getRequestURI();
        String clave = ruta + "|" + request.getRemoteAddr();

        Entrada entrada = cubos.compute(clave, (k, previa) -> new Entrada(
                previa != null ? previa.cubo() : CUPOS.get(ruta).nuevoCubo(),
                Instant.now()));

        ConsumptionProbe intento = entrada.cubo().tryConsumeAndReturnRemaining(1);
        if (intento.isConsumed()) {
            chain.doFilter(request, response);
            return;
        }

        long esperaSegundos = Math.max(1, intento.getNanosToWaitForRefill() / 1_000_000_000L);
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS,
                "Demasiados intentos. Espera " + esperaSegundos + " segundos y vuelve a probar.");
        problema.setTitle("Demasiados intentos");
        problema.setProperty("timestamp", Instant.now());

        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setCharacterEncoding("UTF-8"); // antes de getWriter(), o sale ISO-8859-1
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setHeader("Retry-After", String.valueOf(esperaSegundos));
        objectMapper.writeValue(response.getWriter(), problema);
    }

    /**
     * Olvida las IPs que llevan más de una hora sin aparecer. Sin esto el mapa
     * solo crece: cada IP distinta que toque el login se queda para siempre.
     * Una hora es la ventana larga, así que nadie recupera cupo antes de tiempo.
     */
    @Scheduled(fixedDelay = 10 * 60 * 1000)
    void limpiar() {
        Instant limite = Instant.now().minus(Duration.ofHours(1));
        cubos.entrySet().removeIf(e -> e.getValue().ultimoUso().isBefore(limite));
    }
}
