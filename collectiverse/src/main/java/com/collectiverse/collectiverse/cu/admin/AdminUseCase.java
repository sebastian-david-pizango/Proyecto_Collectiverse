package com.collectiverse.collectiverse.cu.admin;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.collectiverse.collectiverse.cu.admin.exception.UserNotFoundException;
import com.collectiverse.collectiverse.cu.admin.response.ResponseAdminUser;
import com.collectiverse.collectiverse.cu.publication.PublicationMapper;
import com.collectiverse.collectiverse.cu.publication.exception.PublicationNotFoundException;
import com.collectiverse.collectiverse.cu.publication.response.ResponsePublication;
import com.collectiverse.collectiverse.cu.shared.exception.BadRequestException;
import com.collectiverse.collectiverse.cu.shared.exception.ConflictException;
import com.collectiverse.collectiverse.dominio.entity.ModerationStatus;
import com.collectiverse.collectiverse.dominio.entity.Publication;
import com.collectiverse.collectiverse.dominio.repository.RepoPublication;
import com.collectiverse.collectiverse.security.UserAccountsDao;
import com.collectiverse.collectiverse.security.UserAccountsDao.UserRow;

/** Casos de uso del administrador: moderar publicaciones (F07) y gestionar usuarios (F08). */
@Service
public class AdminUseCase {

    private final RepoPublication repoPublication;
    private final UserAccountsDao users;

    public AdminUseCase(RepoPublication repoPublication, UserAccountsDao users) {
        this.repoPublication = repoPublication;
        this.users = users;
    }

    // ===================== F07: moderación de publicaciones =====================

    /** Sin filtro devuelve todas; con estado, solo ese. Las PENDIENTES salen primero las más antiguas. */
    @Transactional(readOnly = true)
    public List<ResponsePublication> listarPublicaciones(String estado) {
        List<Publication> lista;
        if (estado == null || estado.isBlank()) {
            lista = repoPublication.findByStatusTrueOrderByDateDesc();
        } else {
            String e = estado.trim().toUpperCase();
            if (!ModerationStatus.esValido(e)) {
                throw new BadRequestException("Estado de moderación no válido: " + estado);
            }
            lista = repoPublication.findByModerationStatusAndStatusTrueOrderByDateDesc(e);
            if (ModerationStatus.PENDIENTE.equals(e)) {
                lista = lista.stream().sorted(Comparator.comparing(Publication::getDate)).toList();
            }
        }
        return lista.stream().map(PublicationMapper::aResponse).toList();
    }

    @Transactional
    public ResponsePublication aprobar(Integer id, String admin) {
        Publication p = buscarPublicacion(id);
        marcar(p, ModerationStatus.APROBADA, null, admin);
        return PublicationMapper.aResponse(repoPublication.save(p));
    }

    @Transactional
    public ResponsePublication rechazar(Integer id, String motivo, String admin) {
        Publication p = buscarPublicacion(id);
        marcar(p, ModerationStatus.RECHAZADA, motivo.trim(), admin);
        return PublicationMapper.aResponse(repoPublication.save(p));
    }

    private Publication buscarPublicacion(Integer id) {
        return repoPublication.findById(id).orElseThrow(() -> new PublicationNotFoundException(id));
    }

    private void marcar(Publication p, String estado, String motivo, String admin) {
        p.setModerationStatus(estado);
        p.setModerationReason(motivo);
        p.setModeratedBy(admin);
        p.setModeratedAt(LocalDateTime.now());
        p.setModifiedBy(admin);
    }

    // ===================== F08: gestión de usuarios =====================

    @Transactional(readOnly = true)
    public List<ResponseAdminUser> listarUsuarios() {
        return users.listUsers().stream().map(AdminUseCase::aResponse).toList();
    }

    @Transactional
    public ResponseAdminUser banear(String username, String motivo, String admin) {
        UserRow u = buscarUsuario(username);
        if (username.equals(admin)) {
            throw new ConflictException("No puedes banearte a ti mismo");
        }
        if (u.isAdmin()) {
            throw new ConflictException("No se puede banear a un administrador; quítale primero el rol de administrador");
        }
        if (!u.enabled()) {
            throw new ConflictException("El usuario ya está baneado");
        }
        users.ban(username, motivo.trim(), admin);
        return aResponse(buscarUsuario(username));
    }

    @Transactional
    public ResponseAdminUser desbanear(String username) {
        UserRow u = buscarUsuario(username);
        if (u.enabled()) {
            throw new ConflictException("El usuario no está baneado");
        }
        users.unban(username);
        return aResponse(buscarUsuario(username));
    }

    @Transactional
    public ResponseAdminUser darAdmin(String username) {
        UserRow u = buscarUsuario(username);
        if (u.isAdmin()) {
            throw new ConflictException("El usuario ya es administrador");
        }
        if (!u.enabled()) {
            throw new ConflictException("El usuario está baneado; reactívalo antes de hacerlo administrador");
        }
        users.grantAdmin(username);
        return aResponse(buscarUsuario(username));
    }

    @Transactional
    public ResponseAdminUser quitarAdmin(String username, String admin) {
        UserRow u = buscarUsuario(username);
        if (username.equals(admin)) {
            // Evita que el sistema se quede sin administradores
            throw new ConflictException("No puedes quitarte a ti mismo el rol de administrador");
        }
        if (!u.isAdmin()) {
            throw new ConflictException("El usuario no es administrador");
        }
        users.revokeAdmin(username);
        return aResponse(buscarUsuario(username));
    }

    private UserRow buscarUsuario(String username) {
        return users.findUser(username).orElseThrow(() -> new UserNotFoundException(username));
    }

    private static ResponseAdminUser aResponse(UserRow u) {
        return new ResponseAdminUser(u.username(),
                u.authorities().stream().map(a -> a.replaceFirst("^ROLE_", "")).toList(),
                u.enabled(), u.banReason(), u.bannedAt(), u.bannedBy());
    }
}
