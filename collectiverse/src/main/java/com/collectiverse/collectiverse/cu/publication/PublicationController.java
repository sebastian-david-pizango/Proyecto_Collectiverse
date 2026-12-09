package com.collectiverse.collectiverse.cu.publication;

import java.math.BigDecimal;
import java.security.Principal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import com.collectiverse.collectiverse.cu.publication.request.RequestPublication;
import com.collectiverse.collectiverse.cu.publication.request.RequestPublicationDraft;
import com.collectiverse.collectiverse.cu.publication.request.RequestPublicationUpdate;
import com.collectiverse.collectiverse.cu.publication.response.ResponsePublication;

/** Endpoints del caso de uso para Publication. */
@RestController
@RequestMapping("/api/publication")
public class PublicationController {

    private final PublicationUseCase useCase;

    public PublicationController(PublicationUseCase useCase) {
        this.useCase = useCase;
    }

    // GET /api/publication -> catálogo público (solo aprobadas), las más recientes primero.
    // Filtros opcionales: ?q=&username=&type=VENTA|INTERCAMBIO&categoryId=&minPrice=&maxPrice=&sort=recientes|precio_asc|precio_desc
    // F04: ?q= busca por texto en el nombre del producto y en el título/descripción de la publicación
    @GetMapping
    public List<ResponsePublication> listar(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Integer categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) String sort) {
        return useCase.listar(q, username, type, categoryId, minPrice, maxPrice, sort);
    }

    // GET /api/publication/mine -> mis publicaciones (incluye borradores)
    @GetMapping("/mine")
    public List<ResponsePublication> listarMias(Principal principal) {
        return useCase.listarMias(principal.getName());
    }

    // GET /api/publication/{id} -> consulta una (404 si no existe o no es pública y no es tuya)
    @GetMapping("/{id}")
    public ResponsePublication consultar(@PathVariable Integer id, Authentication auth) {
        String usuario = auth == null ? null : auth.getName();
        boolean admin = auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return useCase.consultar(id, usuario, admin);
    }

    // POST /api/publication -> registra; queda PENDIENTE de moderación
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ResponsePublication registrar(@Valid @RequestBody RequestPublication request, Principal principal) {
        return useCase.registrar(request, principal.getName());
    }

    // PUT /api/publication/{id} -> edita (solo el dueño, no borradores); vuelve a PENDIENTE
    @PutMapping("/{id}")
    public ResponsePublication editar(@PathVariable Integer id,
            @Valid @RequestBody RequestPublicationUpdate request, Principal principal) {
        return useCase.editar(id, request, principal.getName());
    }

    // -----------------------------------------------------------------
    // F05 — Borradores
    // -----------------------------------------------------------------

    // POST /api/publication/draft -> guarda como borrador (campos opcionales)
    @PostMapping("/draft")
    @ResponseStatus(HttpStatus.CREATED)
    public ResponsePublication guardarBorrador(@Valid @RequestBody RequestPublicationDraft request,
            Principal principal) {
        return useCase.guardarBorrador(request, principal.getName());
    }

    // PUT /api/publication/{id}/draft -> actualiza un borrador existente (sigue siendo borrador)
    @PutMapping("/{id}/draft")
    public ResponsePublication actualizarBorrador(@PathVariable Integer id,
            @Valid @RequestBody RequestPublicationDraft request, Principal principal) {
        return useCase.actualizarBorrador(id, request, principal.getName());
    }

    // POST /api/publication/{id}/submit -> envía el borrador a moderación (validación estricta)
    @PostMapping("/{id}/submit")
    public ResponsePublication enviarAModeracion(@PathVariable Integer id,
            @Valid @RequestBody RequestPublication request, Principal principal) {
        return useCase.enviarAModeracion(id, request, principal.getName());
    }
}