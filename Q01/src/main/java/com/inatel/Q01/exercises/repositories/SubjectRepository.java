package com.inatel.Q01.exercises.repositories;

import com.inatel.Q01.exercises.models.Subject;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface SubjectRepository extends JpaRepository<Subject, UUID> {
    Optional<Subject> findByNameIgnoreCase(String name);
}
