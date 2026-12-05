package com.collectiverse.collectiverse.cu.shared.exception;

/** Petición inválida por una regla de negocio (se responde 400). */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
