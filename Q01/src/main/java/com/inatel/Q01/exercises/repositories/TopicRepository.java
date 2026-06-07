package com.inatel.Q01.exercises.repositories;

import com.inatel.Q01.exercises.models.Topic;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface TopicRepository extends JpaRepository<Topic, UUID> {
    Optional<Topic> findByNameIgnoreCase(String name);
}
