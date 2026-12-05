package com.collectiverse.collectiverse.cu.publication;

import com.collectiverse.collectiverse.cu.publication.response.ResponsePublication;
import com.collectiverse.collectiverse.cu.publication.response.ResponsePublication.ResponsePublicationExchange;
import com.collectiverse.collectiverse.dominio.entity.Publication;

/** Convierte la entidad en el Response que ve el cliente (lo comparten el usuario y el administrador). */
public final class PublicationMapper {

    private PublicationMapper() {
    }

    public static ResponsePublication aResponse(Publication e) {
        return new ResponsePublication(e.getId(), e.getUsername(), e.getProduct().getId(), e.getTitle(),
                e.getDescription(), e.getType(), e.getState(), e.getDate(),
                e.getExchanges().stream()
                        .map(x -> new ResponsePublicationExchange(x.getId(), x.getRequestedName(),
                                x.getDescription(), x.getQuantity()))
                        .toList(),
                e.getStatus(),
                e.getModerationStatus(), e.getModerationReason(), e.getModeratedBy(), e.getModeratedAt());
    }
}
