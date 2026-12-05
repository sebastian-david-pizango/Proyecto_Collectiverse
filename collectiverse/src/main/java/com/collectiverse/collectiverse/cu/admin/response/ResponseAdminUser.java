package com.collectiverse.collectiverse.cu.admin.response;

import java.time.LocalDateTime;
import java.util.List;

/** Usuario tal como lo ve el administrador (nunca incluye la contraseña). roles sin el prefijo ROLE_. */
public record ResponseAdminUser(String username, List<String> roles, boolean enabled,
        String banReason, LocalDateTime bannedAt, String bannedBy) {
}
