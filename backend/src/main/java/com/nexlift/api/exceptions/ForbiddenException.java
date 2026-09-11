package com.nexlift.api.exceptions;

/**
 * El usuario esta autenticado pero no puede hacer esta operacion. Se traduce a 403.
 * <p>
 * Para accesos a recursos ajenos se prefiere {@link NotFoundException}: un 403
 * confirma que el recurso existe, y eso ya es informacion que no toca dar.
 */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) {
        super(message);
    }
}
