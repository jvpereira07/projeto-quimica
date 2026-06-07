package com.inatel.Q01.module.repositories;

import com.inatel.Q01.module.models.Module;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ModuleRepository extends JpaRepository<Module, UUID> {
}
