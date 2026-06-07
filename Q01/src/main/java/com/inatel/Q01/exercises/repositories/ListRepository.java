package com.inatel.Q01.exercises.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface ListRepository extends JpaRepository<com.inatel.Q01.exercises.models.List, UUID> {
}
