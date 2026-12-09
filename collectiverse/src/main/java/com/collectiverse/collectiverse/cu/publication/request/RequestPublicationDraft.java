package com.collectiverse.collectiverse.cu.publication.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Borrador: todos los campos son opcionales; se valida de verdad al enviar a moderación.
 * Un borrador puede no tener producto, título, tipo ni estado todavía.
 */
public record RequestPublicationDraft(
        Integer idProduct,
        @Size(max = 100, message = "El título no puede pasar de 100 caracteres")
        String title,
        @Size(max = 255, message = "La descripción no puede pasar de 255 caracteres")
        String description,
        @Size(max = 20, message = "El tipo no puede pasar de 20 caracteres")
        String type,
        @Size(max = 20, message = "El estado no puede pasar de 20 caracteres")
        String state,
        @Valid List<RequestPublication.RequestPublicationExchange> exchanges) {
}