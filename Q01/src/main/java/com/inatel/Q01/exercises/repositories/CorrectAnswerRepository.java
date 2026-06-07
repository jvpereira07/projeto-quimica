package com.inatel.Q01.exercises.repositories;

import com.inatel.Q01.exercises.models.CorrectAnswer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface CorrectAnswerRepository extends JpaRepository<CorrectAnswer, UUID> {
    void deleteByExerciseId(UUID exerciseId);
}
