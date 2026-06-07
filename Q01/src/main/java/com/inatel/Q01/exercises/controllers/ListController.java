package com.inatel.Q01.exercises.controllers;

import com.inatel.Q01.exercises.dtos.ListCreateDTO;
import com.inatel.Q01.exercises.dtos.ListGetDTO;
import com.inatel.Q01.exercises.dtos.ListUpdateDTO;
import com.inatel.Q01.exercises.services.ListService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/lists")
public class ListController {
    private final ListService listService;

    public ListController(ListService listService) {
        this.listService = listService;
    }

    @GetMapping
    public ResponseEntity<List<ListGetDTO>> getAll() {
        return ResponseEntity.ok(listService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ListGetDTO> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(listService.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ListGetDTO> create(@RequestBody ListCreateDTO dto) {
        return ResponseEntity.ok(listService.create(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ListGetDTO> update(@PathVariable UUID id, @RequestBody ListUpdateDTO dto) {
        var list = listService.getEntityById(id);
        return ResponseEntity.ok(listService.update(list, dto));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        listService.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
