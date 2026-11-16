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
     * Cuando se tomo el dato, que no es lo mismo que cuando se guardo: se puede
     * registrar una medida de la semana pasada.
     *
     * <p>Aqui habia un {@code @CreationTimestamp} con un comentario que decia
     * que «solo actua si el campo llega nulo». No es cierto en Hibernate 6:
     * sobrescribe siempre al insertar. El servicio calculaba la fecha pedida
     * con cuidado y la anotacion la tiraba, asi que toda medida quedaba
     * fechada en el instante de guardarla y era imposible registrar una
     * anterior. Se vio al sembrar seis semanas de datos: las cuatro medidas
     * salieron con microsegundos de diferencia entre ellas.
     *
     * <p>No hace falta reponer el valor por defecto: quien construye esta
     * entidad —{@code ProfileService.addMetric}— siempre rellena el campo, y
     * usa el dia de hoy cuando la peticion no trae fecha.
     */
    @Column(updatable = false)
    private Instant recordedAt;
}
