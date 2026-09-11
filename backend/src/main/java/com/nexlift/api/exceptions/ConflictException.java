package com.nexlift.api.exceptions;

/** La peticion choca con el estado actual (email ya registrado, sesion ya cerrada). Se traduce a 409. */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
