package com.inatel.Q01.module.controllers;

import com.inatel.Q01.module.dtos.ModuleCreateDTO;
import com.inatel.Q01.module.dtos.ModuleGetDTO;
import com.inatel.Q01.module.dtos.ModuleUpdateDTO;
import com.inatel.Q01.module.services.ModuleService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/modules")
public class ModuleController {
    private final ModuleService moduleService;

    public ModuleController(ModuleService moduleService) {
        this.moduleService = moduleService;
    }

    @GetMapping
    public ResponseEntity<List<ModuleGetDTO>> getAll() {
        List<ModuleGetDTO> dtos = moduleService.getAll();
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ModuleGetDTO> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(moduleService.getById(id));
    }

    @PostMapping
    public ResponseEntity<ModuleGetDTO> create(@RequestBody ModuleCreateDTO dto) {
        return ResponseEntity.ok(moduleService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ModuleGetDTO> update(@PathVariable UUID id, @RequestBody ModuleUpdateDTO dto) {
        var module = moduleService.getEntityById(id);
        return ResponseEntity.ok(moduleService.update(module, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        moduleService.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
