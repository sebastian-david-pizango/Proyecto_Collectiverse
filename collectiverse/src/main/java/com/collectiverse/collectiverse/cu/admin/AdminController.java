package com.collectiverse.collectiverse.cu.admin;

import java.security.Principal;
import java.util.List;

import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import com.collectiverse.collectiverse.cu.admin.request.RequestReason;
import com.collectiverse.collectiverse.cu.admin.response.ResponseAdminUser;
import com.collectiverse.collectiverse.cu.publication.response.ResponsePublication;

/** Endpoints del administrador. SecurityConfig exige ROLE_ADMIN para todo /api/admin/**. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminUseCase useCase;

    public AdminController(AdminUseCase useCase) {
        this.useCase = useCase;
    }

    // ---------- F07: moderación ----------

    // GET /api/admin/publications?status=PENDIENTE|APROBADA|RECHAZADA (sin status = todas)
    @GetMapping("/publications")
    public List<ResponsePublication> publicaciones(@RequestParam(name = "status", required = false) String status) {
        return useCase.listarPublicaciones(status);
    }

    @PutMapping("/publications/{id}/approve")
    public ResponsePublication aprobar(@PathVariable Integer id, Principal principal) {
        return useCase.aprobar(id, principal.getName());
    }

    @PutMapping("/publications/{id}/reject")
    public ResponsePublication rechazar(@PathVariable Integer id, @Valid @RequestBody RequestReason request,
            Principal principal) {
        return useCase.rechazar(id, request.reason(), principal.getName());
    }

    // ---------- F08: usuarios ----------

    @GetMapping("/users")
    public List<ResponseAdminUser> usuarios() {
        return useCase.listarUsuarios();
    }

    @PutMapping("/users/{username}/ban")
    public ResponseAdminUser banear(@PathVariable String username, @Valid @RequestBody RequestReason request,
            Principal principal) {
        return useCase.banear(username, request.reason(), principal.getName());
    }

    @PutMapping("/users/{username}/unban")
    public ResponseAdminUser desbanear(@PathVariable String username) {
        return useCase.desbanear(username);
    }

    @PutMapping("/users/{username}/grant-admin")
    public ResponseAdminUser darAdmin(@PathVariable String username) {
        return useCase.darAdmin(username);
    }

    @PutMapping("/users/{username}/revoke-admin")
    public ResponseAdminUser quitarAdmin(@PathVariable String username, Principal principal) {
        return useCase.quitarAdmin(username, principal.getName());
    }
}
