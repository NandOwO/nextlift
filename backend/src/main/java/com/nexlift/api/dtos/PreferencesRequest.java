package com.nexlift.api.dtos;

import jakarta.validation.constraints.Pattern;
import lombok.Data;

/**
 * Preferencias de presentacion del perfil.
 * <p>
 * De momento solo el sistema de unidades. Existe porque la columna
 * `unit_preference` estaba en la base desde el principio y no habia forma de
 * cambiarla: el selector de Perfil era un desplegable sin nada detras.
 */
@Data
public class PreferencesRequest {

    /**
     * "kg" (kg, cm) o "lb" (libras, pulgadas).
     * <p>
     * El vocabulario lo impone la base: profiles tiene
     * `CHECK (unit_preference IN ('kg','lb'))` desde el principio. Se respeta en
     * vez de migrarlo, que seria cambiar un esquema que funciona por una
     * cuestion de nombres.
     * <p>
     * Es solo una preferencia de pantalla: lo que se guarda en la base sigue
     * siendo siempre metrico. Convertir al almacenar seria imposible de
     * deshacer si alguien cambia de sistema a mitad de un historial.
     */
    @Pattern(regexp = "kg|lb", message = "Sistema de unidades no valido")
    private String unitPreference;
}
