package com.collectiverse.collectiverse.dominio.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import com.collectiverse.collectiverse.dominio.entity.Publication;

public interface RepoPublication extends JpaRepository<Publication, Integer> {

    // Catálogo público: solo publicaciones activas y con el estado de moderación indicado
    List<Publication> findByModerationStatusAndStatusTrue(String moderationStatus);

    // "Mis publicaciones": todas las del usuario, sea cual sea su estado de moderación
    List<Publication> findByUsernameAndStatusTrueOrderByDateDesc(String username);

    // Panel de moderación
    List<Publication> findByStatusTrueOrderByDateDesc();
    List<Publication> findByModerationStatusAndStatusTrueOrderByDateDesc(String moderationStatus);
}
