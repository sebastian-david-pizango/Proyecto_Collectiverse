package com.collectiverse.collectiverse.cu.publication;

import com.collectiverse.collectiverse.cu.publication.response.ResponsePublication;
import com.collectiverse.collectiverse.cu.publication.response.ResponsePublication.ResponseProductImage;
import com.collectiverse.collectiverse.cu.publication.response.ResponsePublication.ResponsePublicationExchange;
import com.collectiverse.collectiverse.dominio.entity.Product;
import com.collectiverse.collectiverse.dominio.entity.Publication;

/** Convierte la entidad en el Response que ve el cliente (lo comparten el usuario y el administrador). */
public final class PublicationMapper {

    private PublicationMapper() {
    }

    public static ResponsePublication aResponse(Publication e) {
        Product pr = e.getProduct(); // puede ser null en un BORRADOR
        return new ResponsePublication(e.getId(), e.getUsername(),
                pr == null ? null : pr.getId(),
                e.getTitle(), e.getDescription(), e.getType(), e.getState(), e.getDate(),
                e.getExchanges().stream()
                        .map(x -> new ResponsePublicationExchange(x.getId(), x.getRequestedName(),
                                x.getDescription(), x.getQuantity()))
                        .toList(),
                e.getStatus(),
                e.getModerationStatus(), e.getModerationReason(), e.getModeratedBy(), e.getModeratedAt(),
                pr == null ? null : pr.getName(),
                pr == null ? null : pr.getPrice(),
                pr == null ? null : pr.getStock(),
                pr == null || pr.getCategory() == null ? null : pr.getCategory().getId(),
                pr == null || pr.getCollection() == null ? null : pr.getCollection().getId(),
                pr == null ? java.util.List.of() : pr.getImages().stream()
                        .filter(i -> !Boolean.FALSE.equals(i.getStatus())) // las desactivadas no se muestran
                        .sorted(java.util.Comparator.comparing(i -> i.getOrder() == null ? 0 : i.getOrder()))
                        .map(i -> new ResponseProductImage(i.getId(), i.getUrl(), i.getOrder()))
                        .toList());
    }
}