package com.inatel.Q01.exercises.repositories;

import com.inatel.Q01.exercises.models.Answer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface AnswerRepository extends JpaRepository<Answer, UUID> {
    void deleteByExerciseId(UUID exerciseId);
}
