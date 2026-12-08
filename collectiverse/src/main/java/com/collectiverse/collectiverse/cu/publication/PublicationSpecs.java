package com.collectiverse.collectiverse.cu.publication;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import com.collectiverse.collectiverse.dominio.entity.ModerationStatus;
import com.collectiverse.collectiverse.dominio.entity.Product;
import com.collectiverse.collectiverse.dominio.entity.Publication;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;

/**
 * F02 – Filtros del catálogo público. Cada filtro solo se agrega a la consulta si trae valor,
 * así no hace falta una consulta distinta por cada combinación (y se evitan los problemas de
 * PostgreSQL con parámetros nulos sin tipo).
 */
final class PublicationSpecs {

    private PublicationSpecs() {
    }

    static Specification<Publication> catalogo(String username, String type, Integer categoryId,
            BigDecimal minPrice, BigDecimal maxPrice) {
        return (root, query, cb) -> {
            List<Predicate> filtros = new ArrayList<>();

            // Base del catálogo público (F07): solo activas y APROBADAS
            filtros.add(cb.equal(root.get("moderationStatus"), ModerationStatus.APROBADA));
            filtros.add(cb.isTrue(root.<Boolean>get("status")));

            if (username != null) {
                filtros.add(cb.like(cb.lower(root.<String>get("username")),
                        "%" + escaparLike(username.toLowerCase()) + "%", '\\'));
            }
            if (type != null) {
                filtros.add(cb.equal(root.get("type"), type));
            }
            if (categoryId != null || minPrice != null || maxPrice != null) {
                Join<Publication, Product> product = root.join("product");
                if (categoryId != null) {
                    filtros.add(cb.equal(product.get("category").get("id"), categoryId));
                }
                if (minPrice != null) {
                    filtros.add(cb.greaterThanOrEqualTo(product.<BigDecimal>get("price"), minPrice));
                }
                if (maxPrice != null) {
                    filtros.add(cb.lessThanOrEqualTo(product.<BigDecimal>get("price"), maxPrice));
                }
            }
            return cb.and(filtros.toArray(new Predicate[0]));
        };
    }

    /** Evita que % y _ escritos por el usuario actúen como comodines del LIKE. */
    private static String escaparLike(String texto) {
        return texto.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
