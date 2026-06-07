package com.inatel.Q01.module.controllers;

import com.inatel.Q01.module.dtos.ContentCreateDTO;
import com.inatel.Q01.module.dtos.ContentGetDTO;
import com.inatel.Q01.module.dtos.ContentUpdateDTO;
import com.inatel.Q01.module.services.ContentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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
@RequestMapping("/contents")
public class ContentController {
    private final ContentService contentService;

    public ContentController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping
    public ResponseEntity<List<ContentGetDTO>> getAll() {
        return ResponseEntity.ok(contentService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ContentGetDTO> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(contentService.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ContentGetDTO> create(@RequestBody ContentCreateDTO dto) {
        return ResponseEntity.ok(contentService.create(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ContentGetDTO> update(@PathVariable UUID id, @RequestBody ContentUpdateDTO dto) {
        var content = contentService.getEntityById(id);
        return ResponseEntity.ok(contentService.update(content, dto));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        contentService.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}