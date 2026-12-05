-- =====================================================================
-- F07 (moderación de publicaciones) y F08 (baneo de usuarios)
-- Ejecutar UNA SOLA VEZ en la consola SQL de Neon, antes de levantar el backend.
-- =====================================================================

-- F07: estado de moderación de cada publicación.
-- DEFAULT 'APROBADA' => las publicaciones que ya existen siguen visibles en el catálogo.
-- (las nuevas las crea el backend con 'PENDIENTE')
ALTER TABLE publication
    ADD COLUMN moderation_status varchar(20) NOT NULL DEFAULT 'APROBADA',
    ADD COLUMN moderation_reason varchar(255),
    ADD COLUMN moderated_by      varchar(50),
    ADD COLUMN moderated_at      timestamp;

ALTER TABLE publication
    ADD CONSTRAINT ck_publication_moderation
    CHECK (moderation_status IN ('PENDIENTE', 'APROBADA', 'RECHAZADA'));

-- F08: baneo. Un usuario baneado tiene users.enabled = false (Spring Security le
-- impide autenticarse). Estas columnas guardan el motivo, quién lo baneó y cuándo.
ALTER TABLE users
    ADD COLUMN ban_reason varchar(255),
    ADD COLUMN banned_at  timestamp,
    ADD COLUMN banned_by  varchar(50);
