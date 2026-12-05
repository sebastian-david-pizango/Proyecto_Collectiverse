package com.collectiverse.collectiverse.cu.publication;

import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.collectiverse.collectiverse.cu.product.exception.ProductNotFoundException;
import com.collectiverse.collectiverse.cu.publication.exception.PublicationNotFoundException;
import com.collectiverse.collectiverse.cu.publication.request.RequestPublication;
import com.collectiverse.collectiverse.cu.publication.request.RequestPublication.RequestPublicationExchange;
import com.collectiverse.collectiverse.cu.publication.request.RequestPublicationUpdate;
import com.collectiverse.collectiverse.cu.publication.response.ResponsePublication;
import com.collectiverse.collectiverse.dominio.entity.ModerationStatus;
import com.collectiverse.collectiverse.dominio.entity.Product;
import com.collectiverse.collectiverse.dominio.entity.Publication;
import com.collectiverse.collectiverse.dominio.repository.RepoProduct;
import com.collectiverse.collectiverse.dominio.repository.RepoPublication;
import com.collectiverse.collectiverse.security.UserAccountsDao;

/** Caso de uso: consultar, registrar y editar Publication (toda publicación nueva o editada pasa por moderación). */
@Service
public class PublicationUseCase {

    private final RepoPublication repository;
    private final RepoProduct repoProduct;
    private final UserAccountsDao users;

    public PublicationUseCase(RepoPublication repository, RepoProduct repoProduct, UserAccountsDao users) {
        this.repository = repository;
        this.repoProduct = repoProduct;
        this.users = users;
    }

    /** Catálogo público: solo publicaciones APROBADAS y de usuarios que no están baneados. */
    @Transactional(readOnly = true)
    public List<ResponsePublication> listar() {
        Set<String> baneados = users.bannedUsernames();
        return repository.findByModerationStatusAndStatusTrue(ModerationStatus.APROBADA).stream()
                .filter(p -> !baneados.contains(p.getUsername()))
                .map(PublicationMapper::aResponse)
                .toList();
    }

    /** Todas las publicaciones del usuario, con su estado de moderación y el motivo si fue rechazada. */
    @Transactional(readOnly = true)
    public List<ResponsePublication> listarMias(String usuario) {
        return repository.findByUsernameAndStatusTrueOrderByDateDesc(usuario).stream()
                .map(PublicationMapper::aResponse)
                .toList();
    }

    /**
     * Una publicación no aprobada solo la ven su dueño y los administradores;
     * para el resto responde 404, igual que si no existiera.
     */
    @Transactional(readOnly = true)
    public ResponsePublication consultar(Integer id, String usuario, boolean admin) {
        Publication p = repository.findById(id)
                .orElseThrow(() -> new PublicationNotFoundException(id));
        boolean publica = ModerationStatus.APROBADA.equals(p.getModerationStatus())
                && Boolean.TRUE.equals(p.getStatus())
                && !users.bannedUsernames().contains(p.getUsername());
        boolean duenoOAdmin = admin || p.getUsername().equals(usuario);
        if (!publica && !duenoOAdmin) {
            throw new PublicationNotFoundException(id);
        }
        return PublicationMapper.aResponse(p);
    }

    @Transactional
    public ResponsePublication registrar(RequestPublication request, String usuario) {
        // El producto publicado debe existir
        Product product = repoProduct.findById(request.idProduct())
                .orElseThrow(() -> new ProductNotFoundException(request.idProduct()));
        Publication p = new Publication();
        p.setUsername(usuario); // dueño de la publicación
        p.setProduct(product);
        p.setTitle(request.title());
        p.setDescription(request.description());
        p.setType(request.type());
        p.setState(request.state());
        p.setCreatedBy(usuario);
        p.setModerationStatus(ModerationStatus.PENDIENTE); // F07: espera la revisión de un administrador
        // Agrega los intercambios solicitados, si los hay
        if (request.exchanges() != null) {
            for (RequestPublicationExchange item : request.exchanges()) {
                p.addExchange(item.requestedName(), item.description(), item.quantity());
            }
        }
        // Los intercambios nuevos también necesitan createdBy (campo obligatorio)
        p.getExchanges().forEach(x -> x.setCreatedBy(usuario));
        return PublicationMapper.aResponse(repository.save(p));
    }

    /**
     * Edita título, descripción e intercambios. Solo el dueño puede editar (para otro usuario
     * responde 404). La publicación vuelve a PENDIENTE y deja de ser pública hasta que se apruebe.
     */
    @Transactional
    public ResponsePublication editar(Integer id, RequestPublicationUpdate request, String usuario) {
        Publication p = repository.findById(id)
                .filter(x -> x.getUsername().equals(usuario))
                .orElseThrow(() -> new PublicationNotFoundException(id));
        p.setTitle(request.title());
        p.setDescription(request.description());
        p.setModifiedBy(usuario);
        if ("INTERCAMBIO".equals(p.getType())) {
            p.getExchanges().clear(); // orphanRemoval borra los anteriores
            if (request.exchanges() != null) {
                for (RequestPublicationExchange item : request.exchanges()) {
                    p.addExchange(item.requestedName(), item.description(), item.quantity());
                }
            }
            p.getExchanges().forEach(x -> x.setCreatedBy(usuario));
        }
        p.setModerationStatus(ModerationStatus.PENDIENTE);
        p.setModerationReason(null);
        p.setModeratedBy(null);
        p.setModeratedAt(null);
        return PublicationMapper.aResponse(repository.save(p));
    }
}
