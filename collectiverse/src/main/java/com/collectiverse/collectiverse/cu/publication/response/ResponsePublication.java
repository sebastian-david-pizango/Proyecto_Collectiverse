package com.collectiverse.collectiverse.cu.publication.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Datos que se devuelven al cliente (nunca se expone la entidad completa). */
public record ResponsePublication(Integer id, String username, Integer idProduct, String title,
        String description, String type, String state, LocalDateTime date,
        List<ResponsePublicationExchange> exchanges, Boolean status,
        String moderationStatus, String moderationReason, String moderatedBy, LocalDateTime moderatedAt,
        // Datos del producto (para precargar el formulario de edición)
        String productName, BigDecimal price, Integer stock, Integer idCategory, Integer idCollection,
        List<ResponseProductImage> images) {

    public record ResponsePublicationExchange(Integer id, String requestedName, String description, Integer quantity) {
    }

    public record ResponseProductImage(Integer id, String url, Integer order) {
    }
}
