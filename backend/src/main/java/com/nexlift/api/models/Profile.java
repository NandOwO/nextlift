package com.nexlift.api.models;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "profiles")
public class Profile {

    @Id
    private UUID id;

    private String username;
    
    @Column(name = "full_name")
    private String fullName;
    
    @Column(name = "avatar_url")
    private String avatarUrl;
    
    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;
    
    @Column(name = "onboarding_completed")
    private Boolean onboardingCompleted;
    
    @Column(name = "unit_preference")
    private String unitPreference;

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "id")
    private User user;

    /**
     * Un valor único para {@link #username}.
     * <p>
     * La columna tiene unicidad global en la base ({@code profiles_username_key})
     * y se rellenaba con el nombre visible tal cual. Efecto: dos personas
     * llamadas "Carlos" no podían registrarse las dos; la segunda recibía un 500
     * genérico ("Algo ha fallado por nuestra parte") en vez de un mensaje, porque
     * el choque saltaba al insertar y no antes.
     * <p>
     * El nombre que se enseña en pantalla es {@code full_name}; este campo solo
     * necesita no repetirse, así que se le pega un trozo del id del usuario, que
     * ya es único por construcción. Nadie lee esta columna todavía: se mantiene
     * legible por si algún día se usa como identificador público.
     */
    public static String handleUnico(UUID id, String nombre) {
        String base = nombre == null ? "" : java.text.Normalizer
                .normalize(nombre, java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(java.util.Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");

        if (base.isBlank()) base = "usuario";
        if (base.length() > 24) base = base.substring(0, 24).replaceAll("-$", "");

        return base + "-" + id.toString().substring(0, 8);
    }
}
