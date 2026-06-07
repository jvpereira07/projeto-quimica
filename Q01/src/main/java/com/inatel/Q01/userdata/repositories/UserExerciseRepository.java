package com.inatel.Q01.userdata.repositories;

import com.inatel.Q01.userdata.models.UserExercise;
import com.inatel.Q01.user.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface UserExerciseRepository extends JpaRepository<UserExercise, UUID> {
    List<UserExercise> findByUserId(UUID userId);
}
