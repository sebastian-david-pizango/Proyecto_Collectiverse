package com.collectiverse.collectiverse.cu.publication;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.collectiverse.collectiverse.cu.product.exception.ProductNotFoundException;
import com.collectiverse.collectiverse.cu.shared.exception.BadRequestException;
import com.collectiverse.collectiverse.cu.publication.exception.PublicationNotFoundException;
import com.collectiverse.collectiverse.cu.publication.request.RequestPublication;
import com.collectiverse.collectiverse.cu.publication.request.RequestPublication.RequestPublicationExchange;
import com.collectiverse.collectiverse.cu.publication.request.RequestPublicationUpdate;
import com.collectiverse.collectiverse.cu.publication.request.RequestPublicationUpdate.RequestProductImage;
import com.collectiverse.collectiverse.cu.publication.response.ResponsePublication;
import com.collectiverse.collectiverse.dominio.entity.Category;
import com.collectiverse.collectiverse.dominio.entity.CollectionEntity;
import com.collectiverse.collectiverse.dominio.entity.ModerationStatus;
import com.collectiverse.collectiverse.dominio.entity.Product;
import com.collectiverse.collectiverse.dominio.entity.Publication;
import com.collectiverse.collectiverse.dominio.repository.RepoCategory;
import com.collectiverse.collectiverse.dominio.repository.RepoCollection;
import com.collectiverse.collectiverse.dominio.repository.RepoProduct;
import com.collectiverse.collectiverse.dominio.repository.RepoPublication;
import com.collectiverse.collectiverse.security.UserAccountsDao;

/** Caso de uso: consultar, registrar y editar Publication (toda publicación nueva o editada pasa por moderación). */
@Service
public class PublicationUseCase {

    private final RepoPublication repository;
    private final RepoProduct repoProduct;
    private final RepoCategory repoCategory;     // OJO: ajusta el nombre si tu repositorio se llama distinto
    private final RepoCollection repoCollection; // OJO: ajusta el nombre si tu repositorio se llama distinto
    private final UserAccountsDao users;

    public PublicationUseCase(RepoPublication repository, RepoProduct repoProduct,
            RepoCategory repoCategory, RepoCollection repoCollection, UserAccountsDao users) {
        this.repository = repository;
        this.repoProduct = repoProduct;
        this.repoCategory = repoCategory;
        this.repoCollection = repoCollection;
        this.users = users;
    }

    /**
     * Catálogo público (F07 + F02): solo publicaciones APROBADAS y de usuarios no baneados.
     * Siempre sale ordenado: las más recientes primero (o por precio si se pide). Todos los filtros son opcionales.
     *
     * @param username   texto contenido en el nombre del vendedor
     * @param type       VENTA o INTERCAMBIO
     * @param categoryId categoría del producto publicado
     * @param minPrice   precio mínimo del producto (inclusive)
     * @param maxPrice   precio máximo del producto (inclusive)
     * @param sort       recientes (por defecto), precio_asc o precio_desc
     */
    @Transactional(readOnly = true)
    public List<ResponsePublication> listar(String username, String type, Integer categoryId,
            BigDecimal minPrice, BigDecimal maxPrice, String sort) {
        String tipo = normalizarTipo(type);
        if (minPrice != null && minPrice.signum() < 0 || maxPrice != null && maxPrice.signum() < 0) {
            throw new BadRequestException("El precio no puede ser negativo");
        }
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new BadRequestException("El precio mínimo no puede ser mayor que el máximo");
        }
        Sort orden = ordenar(sort);

        Set<String> baneados = users.bannedUsernames();
        return repository.findAll(PublicationSpecs.catalogo(vacioANulo(username), tipo, categoryId, minPrice, maxPrice), orden)
                .stream()
                .filter(p -> !baneados.contains(p.getUsername()))
                .map(PublicationMapper::aResponse)
                .toList();
    }

    // --- F02: validación de los parámetros de filtro/orden ---

    private static final Sort MAS_RECIENTES = Sort.by(Sort.Direction.DESC, "date").and(Sort.by(Sort.Direction.DESC, "id"));

    private static Sort ordenar(String sort) {
        String valor = vacioANulo(sort);
        if (valor == null || valor.equalsIgnoreCase("recientes")) return MAS_RECIENTES;
        return switch (valor.toLowerCase()) {
            case "precio_asc" -> Sort.by(Sort.Direction.ASC, "product.price").and(MAS_RECIENTES);
            case "precio_desc" -> Sort.by(Sort.Direction.DESC, "product.price").and(MAS_RECIENTES);
            default -> throw new BadRequestException("Orden no válido (usa recientes, precio_asc o precio_desc)");
        };
    }

    private static String normalizarTipo(String type) {
        String valor = vacioANulo(type);
        if (valor == null) return null;
        valor = valor.toUpperCase();
        if (!valor.equals("VENTA") && !valor.equals("INTERCAMBIO")) {
            throw new BadRequestException("Tipo no válido (usa VENTA o INTERCAMBIO)");
        }
        return valor;
    }

    private static String vacioANulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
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
     * Edita toda la publicación: título, descripción, estado, intercambios y los datos del producto
     * (nombre, precio, stock, categoría, colección e imágenes). Solo el dueño puede editar (para otro
     * usuario responde 404). La publicación vuelve a PENDIENTE y deja de ser pública hasta que se apruebe.
     */
    @Transactional
    public ResponsePublication editar(Integer id, RequestPublicationUpdate request, String usuario) {
        Publication p = repository.findById(id)
                .filter(x -> x.getUsername().equals(usuario))
                .orElseThrow(() -> new PublicationNotFoundException(id));

        // --- Datos de la publicación ---
        p.setTitle(request.title());
        p.setDescription(request.description());
        p.setState(request.state());
        p.setModifiedBy(usuario);

        // --- Datos del producto ---
        Category category = repoCategory.findById(request.idCategory())
                .orElseThrow(() -> new BadRequestException("La categoría indicada no existe"));
        CollectionEntity collection = null;
        if (request.idCollection() != null) {
            collection = repoCollection.findById(request.idCollection())
                    .orElseThrow(() -> new BadRequestException("La colección indicada no existe"));
        }
        Product product = p.getProduct();
        product.setName(request.productName());
        product.setPrice(request.price());
        product.setStock(request.stock());
        product.setCategory(category);
        product.setCollection(collection); // null = sin colección
        product.setModifiedBy(usuario);
        if (request.images() != null) { // null = dejar las imágenes como están
            product.getImages().clear(); // orphanRemoval borra las anteriores
            for (RequestProductImage img : request.images()) {
                product.addImage(img.url(), img.order());
            }
            product.getImages().forEach(i -> i.setCreatedBy(usuario));
        }
        repoProduct.save(product);

        // --- Intercambios (solo publicaciones de INTERCAMBIO) ---
        if ("INTERCAMBIO".equals(p.getType())) {
            p.getExchanges().clear(); // orphanRemoval borra los anteriores
            if (request.exchanges() != null) {
                for (RequestPublicationExchange item : request.exchanges()) {
                    p.addExchange(item.requestedName(), item.description(), item.quantity());
                }
            }
            p.getExchanges().forEach(x -> x.setCreatedBy(usuario));
        }

        // --- Moderación: toda edición vuelve a revisión ---
        p.setModerationStatus(ModerationStatus.PENDIENTE);
        p.setModerationReason(null);
        p.setModeratedBy(null);
        p.setModeratedAt(null);
        return PublicationMapper.aResponse(repository.save(p));
    }
}
