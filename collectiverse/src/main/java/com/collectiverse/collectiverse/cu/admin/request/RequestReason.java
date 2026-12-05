package com.collectiverse.collectiverse.cu.admin.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Motivo obligatorio al rechazar una publicación o banear a un usuario. */
public record RequestReason(
        @NotBlank(message = "El motivo es obligatorio")
        @Size(max = 255, message = "El motivo no puede pasar de 255 caracteres")
        String reason) {
}
