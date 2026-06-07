package com.inatel.Q01.exercises.repositories;

import com.inatel.Q01.exercises.models.Exercise;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ExerciseRepository extends JpaRepository<Exercise, UUID> {

    @Query("SELECT DISTINCT e FROM Exercise e LEFT JOIN FETCH e.answers LEFT JOIN FETCH e.correctAnswers")
    List<Exercise> findAllWithAnswers();

    @Query("SELECT e FROM Exercise e LEFT JOIN FETCH e.answers LEFT JOIN FETCH e.correctAnswers WHERE e.id = :id")
    Optional<Exercise> findByIdWithAnswers(UUID id);
}
