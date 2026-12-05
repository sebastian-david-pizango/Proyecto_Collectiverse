package com.collectiverse.collectiverse.cu.admin.exception;

import com.collectiverse.collectiverse.cu.shared.exception.ResourceNotFoundException;

/** Se lanza cuando no existe el usuario indicado. */
public class UserNotFoundException extends ResourceNotFoundException {

    public UserNotFoundException(String username) {
        super("Usuario no encontrado: " + username);
    }
}
