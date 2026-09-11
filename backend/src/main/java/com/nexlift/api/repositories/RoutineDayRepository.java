package com.nexlift.api.repositories;

import com.nexlift.api.models.RoutineDay;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface RoutineDayRepository extends JpaRepository<RoutineDay, UUID> {

    /**
     * Busca un dia de rutina comprobando la propiedad en la propia consulta.
     * <p>
     * Usar siempre este metodo en lugar de {@code findById} cuando el id venga
     * del cliente: un {@code findById} sin filtro por usuario permite operar
     * sobre las rutinas de cualquier otro usuario con solo cambiar el UUID.
     */
    Optional<RoutineDay> findByIdAndRoutineUserId(UUID id, UUID userId);
}
