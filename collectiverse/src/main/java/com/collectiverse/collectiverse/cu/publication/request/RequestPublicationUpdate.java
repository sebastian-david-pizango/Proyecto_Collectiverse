package com.collectiverse.collectiverse.cu.publication.request;

import java.util.List;

import com.collectiverse.collectiverse.cu.publication.request.RequestPublication.RequestPublicationExchange;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Datos editables de una publicación. El producto y el tipo no cambian. */
public record RequestPublicationUpdate(
        @NotBlank(message = "El título es obligatorio")
        @Size(max = 100, message = "El título no puede pasar de 100 caracteres")
        String title,
        @Size(max = 255, message = "La descripción no puede pasar de 255 caracteres")
        String description,
        @Valid List<RequestPublicationExchange> exchanges) { // solo aplica a publicaciones de INTERCAMBIO
}
