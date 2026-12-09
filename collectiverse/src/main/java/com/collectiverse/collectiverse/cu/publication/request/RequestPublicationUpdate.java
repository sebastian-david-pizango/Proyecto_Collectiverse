package com.collectiverse.collectiverse.cu.publication.request;

import java.math.BigDecimal;
import java.util.List;

import com.collectiverse.collectiverse.cu.publication.request.RequestPublication.RequestPublicationExchange;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Datos editables de una publicación y de su producto. El tipo (VENTA / INTERCAMBIO) no cambia
 * y tampoco se cambia el producto al que apunta: lo que se edita es el contenido del producto.
 */
public record RequestPublicationUpdate(
        // --- Publicación ---
        @NotBlank(message = "El título es obligatorio")
        @Size(max = 100, message = "El título no puede pasar de 100 caracteres")
        String title,
        @Size(max = 255, message = "La descripción no puede pasar de 255 caracteres")
        String description,
        @NotBlank(message = "El estado es obligatorio")
        @Size(max = 20, message = "El estado no puede pasar de 20 caracteres")
        String state,

        // --- Producto ---
        @NotBlank(message = "El nombre del producto es obligatorio")
        @Size(max = 100, message = "El nombre del producto no puede pasar de 100 caracteres")
        String productName,
        @NotNull(message = "El precio es obligatorio")
        @DecimalMin(value = "0.0", message = "El precio no puede ser negativo")
        @Digits(integer = 8, fraction = 2, message = "El precio admite hasta 8 enteros y 2 decimales")
        BigDecimal price,
        @NotNull(message = "El stock es obligatorio")
        @Min(value = 0, message = "El stock no puede ser negativo")
        Integer stock,
        @NotNull(message = "La categoría es obligatoria")
        Integer idCategory,
        Integer idCollection,                       // opcional: null = sin colección
        @Valid List<RequestProductImage> images,    // opcional: null = no tocar las imágenes

        // --- Intercambios ---
        @Valid List<RequestPublicationExchange> exchanges) { // solo aplica a publicaciones de INTERCAMBIO

    /** Imagen del producto. Si se envía la lista, reemplaza a las anteriores. */
    public record RequestProductImage(
            @NotBlank(message = "La URL de la imagen es obligatoria")
            @Size(max = 255, message = "La URL de la imagen no puede pasar de 255 caracteres")
            String url,
            Integer order) {
    }
}