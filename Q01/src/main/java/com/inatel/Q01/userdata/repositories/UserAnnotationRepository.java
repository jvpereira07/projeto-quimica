package com.inatel.Q01.userdata.repositories;

import com.inatel.Q01.userdata.models.UserAnnotation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserAnnotationRepository extends JpaRepository<UserAnnotation, UUID> {
    List<UserAnnotation> findByUserId(UUID userId);
    Optional<UserAnnotation> findByIdAndUserId(UUID id, UUID userId);
}
