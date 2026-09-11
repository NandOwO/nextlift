package com.nexlift.api.models;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "body_metrics")
public class BodyMetric {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /**
     * Solo por compatibilidad con lo ya guardado: el peso vive en weight_logs.
     * No se escribe desde V5; ver la migracion V5__peso_una_sola_fuente.sql.
     */
    private Double weightKg;

    private Double bodyFatPercentage;

    private String photoUrl;

    /**
     * Cuando se tomo el dato. Con @CreationTimestamp siempre era el instante de
     * guardar, asi que no se podia registrar una foto de ayer.
     * {@link org.hibernate.annotations.CreationTimestamp} solo actua si el
     * campo llega nulo, asi que sigue funcionando cuando no se indica fecha.
     */
    @CreationTimestamp
    @Column(updatable = false)
    private Instant recordedAt;
}
