package com.nexlift.api.exceptions;

/** La sesion no vale: token de refresco caducado, revocado o desconocido. Se traduce a 401. */
public class UnauthorizedException extends RuntimeException {
    public UnauthorizedException(String message) {
        super(message);
    }
}
