package com.nexlift.api.exceptions;

/** El recurso no existe, o existe pero no es de quien pregunta. Se traduce a 404. */
public class NotFoundException extends RuntimeException {
    public NotFoundException(String message) {
        super(message);
    }
}
