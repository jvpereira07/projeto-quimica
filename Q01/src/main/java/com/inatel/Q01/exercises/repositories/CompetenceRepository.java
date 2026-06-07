package com.inatel.Q01.exercises.repositories;

import com.inatel.Q01.exercises.models.Competence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CompetenceRepository extends JpaRepository<Competence, UUID> {
    Optional<Competence> findByNameIgnoreCase(String name);
}
