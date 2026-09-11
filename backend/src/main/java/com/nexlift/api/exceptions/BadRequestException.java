package com.nexlift.api.exceptions;

/** Los datos enviados no sirven para completar la operacion. Se traduce a 400. */
public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) {
        super(message);
    }
}
