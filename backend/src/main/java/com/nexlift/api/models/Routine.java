package com.nexlift.api.models;

import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "routines")
public class Routine {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(name = "share_token")
    private UUID shareToken;

    @Column(name = "share_description", columnDefinition = "TEXT")
    private String shareDescription;

    @Column(nullable = false)
    private boolean isActive = true;

    /**
     * Sesion suelta creada desde "Entrenamiento express". Existe como rutina
     * porque el entrenamiento necesita un dia sobre el que abrirse, pero no
     * es algo que la persona haya guardado: no sale en el listado.
     */
    @Column(nullable = false)
    private boolean isExpress = false;

    @OneToMany(mappedBy = "routine", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("dayOrder ASC")
    private List<RoutineDay> days = new ArrayList<>();
}
