package com.inatel.Q01.exercises.repositories;

import com.inatel.Q01.exercises.models.Discipline;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface DisciplineRepository extends JpaRepository<Discipline, UUID> {
    java.util.Optional<Discipline> findByNameIgnoreCase(String name);
}
