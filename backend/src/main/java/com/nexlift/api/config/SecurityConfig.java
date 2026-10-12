package com.nexlift.api.config;

import com.nexlift.api.security.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * Configuración de seguridad.
 *
 * <h2>El modelo de autorización es por propiedad del recurso, no por rol</h2>
 *
 * Aquí no hay {@code hasRole} y es deliberado. NexLift tiene un solo tipo de
 * actor: quien entrena. No existe panel de administración, ni nadie que
 * supervise a otros, ni datos compartidos que alguien tenga que moderar, así
 * que un rol elevado no tendría a qué dar acceso. Lo que gobierna el acceso es
 * a <em>qué datos</em> llega cada quien, y eso se decide por propiedad:
 *
 * <ul>
 *   <li><b>La identidad nunca viene del cliente.</b> Ningún endpoint acepta un
 *       identificador de usuario como parámetro. Los servicios reciben el
 *       {@code User} autenticado que resuelve {@link JwtAuthenticationFilter} a
 *       partir del token, de modo que no hay nada que manipular en la petición
 *       para hacerse pasar por otra persona.</li>
 *   <li><b>Las consultas se acotan por ese usuario.</b> Los repositorios buscan
 *       por {@code userId}, no por el id suelto del recurso.</li>
 *   <li><b>El único id que llega de fuera se valida antes de usarse.</b> Es el
 *       de la sesión de entrenamiento, y se comprueba contra su dueño antes de
 *       tocar nada.</li>
 *   <li><b>Lo ajeno responde 404 y no 403.</b> Un 403 confirmaría que ese
 *       identificador existe; el 404 no dice ni que sí ni que no.</li>
 * </ul>
 *
 * Las carpetas 10 y 11 de la colección de Postman comprueban esto de punta a
 * punta: una segunda cuenta intenta leer, modificar y borrar la rutina de la
 * primera, y recibe 404 en los tres casos sin que la rutina se altere.
 *
 * <h2>Las tres rutas abiertas</h2>
 *
 * <ul>
 *   <li>{@code /api/auth/**} — registro, login y renovación: hay que poder
 *       llegar sin token, que es justo lo que se viene a conseguir. Es también
 *       la única parte con límite de intentos por IP, porque es la única donde
 *       se puede probar a adivinar.</li>
 *   <li>{@code /api/routines/shared/**} — el enlace para compartir una rutina.
 *       El token del enlace <em>es</em> la credencial: quien lo tiene puede
 *       verla, y quien la compartió puede revocarlo.</li>
 *   <li>{@code /actuator/health} — lo consulta el contenedor para saber si la
 *       aplicación arrancó. Solo devuelve el estado.</li>
 * </ul>
 *
 * <h2>Sin sesión y sin CSRF, a propósito</h2>
 *
 * La política es {@code STATELESS}: el servidor no guarda sesión y cada
 * petición se autentica sola con su token. Por eso CSRF está desactivado —no
 * hay cookie de sesión que un sitio ajeno pueda hacer viajar sin querer, y el
 * token va en una cabecera que solo pone la aplicación.
 */
@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;
    private final AuthenticationProvider authenticationProvider;

    /**
     * Orígenes permitidos, separados por comas. Viene de CORS_ALLOWED_ORIGINS.
     * <p>
     * En el NAS la web y la API comparten dominio, así que esto solo hace
     * falta para el servidor de desarrollo de Angular, que vive en otro
     * puerto. La app instalada es una PWA: se ejecuta desde el mismo origen
     * que la web y no necesita ninguna entrada aquí.
     */
    @Value("${cors.allowed-origins}")
    private List<String> allowedOrigins;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/**", "/api/routines/shared/**", "/actuator/health").permitAll()
                        .anyRequest().authenticated()
                )
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .authenticationProvider(authenticationProvider)
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(allowedOrigins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
