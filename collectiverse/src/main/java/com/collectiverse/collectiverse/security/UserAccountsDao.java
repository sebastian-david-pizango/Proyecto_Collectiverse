package com.collectiverse.collectiverse.security;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Acceso a las tablas users / authorities de Spring Security (no tienen entidad JPA).
 * Baneo = users.enabled = false: Spring Security rechaza el login de las cuentas deshabilitadas.
 * Las columnas ban_reason, banned_at y banned_by se agregan con sql/migracion_f07_f08.sql.
 */
@Repository
public class UserAccountsDao {

    public static final String ROLE_ADMIN = "ROLE_ADMIN";

    /** authorities viene con el prefijo ROLE_ (ej. ["ROLE_ADMIN", "ROLE_USER"]). */
    public record UserRow(String username, boolean enabled, String banReason, LocalDateTime bannedAt,
            String bannedBy, List<String> authorities) {
        public boolean isAdmin() {
            return authorities.contains(ROLE_ADMIN);
        }
    }

    private static final String SELECT_USERS = """
            SELECT u.username, u.enabled, u.ban_reason, u.banned_at, u.banned_by,
                   COALESCE(string_agg(a.authority, ',' ORDER BY a.authority), '') AS authorities
            FROM users u
            LEFT JOIN authorities a ON a.username = u.username
            """;
    private static final String GROUP_BY =
            " GROUP BY u.username, u.enabled, u.ban_reason, u.banned_at, u.banned_by ";

    private final JdbcTemplate jdbc;

    public UserAccountsDao(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<UserRow> listUsers() {
        return jdbc.query(SELECT_USERS + GROUP_BY + " ORDER BY u.username", UserAccountsDao::map);
    }

    public Optional<UserRow> findUser(String username) {
        return jdbc.query(SELECT_USERS + " WHERE u.username = ? " + GROUP_BY, UserAccountsDao::map, username)
                .stream().findFirst();
    }

    /** Usuarios baneados: sus publicaciones se ocultan del catálogo público. */
    public Set<String> bannedUsernames() {
        return new HashSet<>(jdbc.queryForList("SELECT username FROM users WHERE enabled = false", String.class));
    }

    public void ban(String username, String reason, String bannedBy) {
        jdbc.update("UPDATE users SET enabled = false, ban_reason = ?, banned_at = CURRENT_TIMESTAMP, "
                + "banned_by = ? WHERE username = ?", reason, bannedBy, username);
    }

    public void unban(String username) {
        jdbc.update("UPDATE users SET enabled = true, ban_reason = NULL, banned_at = NULL, "
                + "banned_by = NULL WHERE username = ?", username);
    }

    public void grantAdmin(String username) {
        jdbc.update("INSERT INTO authorities (username, authority) "
                + "SELECT CAST(? AS VARCHAR), CAST(? AS VARCHAR) "
                + "WHERE NOT EXISTS (SELECT 1 FROM authorities WHERE username = ? AND authority = ?)",
                username, ROLE_ADMIN, username, ROLE_ADMIN);
    }

    public void revokeAdmin(String username) {
        jdbc.update("DELETE FROM authorities WHERE username = ? AND authority = ?", username, ROLE_ADMIN);
    }

    private static UserRow map(ResultSet rs, int rowNum) throws SQLException {
        Timestamp bannedAt = rs.getTimestamp("banned_at");
        String authorities = rs.getString("authorities");
        return new UserRow(
                rs.getString("username"),
                rs.getBoolean("enabled"),
                rs.getString("ban_reason"),
                bannedAt == null ? null : bannedAt.toLocalDateTime(),
                rs.getString("banned_by"),
                authorities == null || authorities.isBlank() ? List.of() : List.of(authorities.split(",")));
    }
}
