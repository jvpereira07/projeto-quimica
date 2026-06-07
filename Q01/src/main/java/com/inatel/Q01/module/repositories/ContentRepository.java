package com.inatel.Q01.module.repositories;

import com.inatel.Q01.module.models.Content;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ContentRepository extends JpaRepository<Content, UUID> {
}