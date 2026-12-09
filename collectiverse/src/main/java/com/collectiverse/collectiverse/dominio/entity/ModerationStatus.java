package com.collectiverse.collectiverse.dominio.entity;

import java.util.Set;

/** Estados de moderación de una publicación (columna publication.moderation_status). */
public final class ModerationStatus {
    public static final String BORRADOR  = "BORRADOR";  // NUEVO: guardado por el dueño, aún no enviado a revisión
    public static final String PENDIENTE = "PENDIENTE"; // recién creada o editada, espera revisión
    public static final String APROBADA  = "APROBADA";  // visible en el catálogo público
    public static final String RECHAZADA = "RECHAZADA"; // un administrador la rechazó (con motivo)

    private static final Set<String> VALIDOS = Set.of(BORRADOR, PENDIENTE, APROBADA, RECHAZADA);

    private ModerationStatus() {
    }

    public static boolean esValido(String estado) {
        return estado != null && VALIDOS.contains(estado);
    }
}