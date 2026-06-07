package com.inatel.Q01.exercises.controllers;

import com.inatel.Q01.exercises.dtos.ExerciseCreateDTO;
import com.inatel.Q01.exercises.dtos.ExerciseGetDTO;
import com.inatel.Q01.exercises.dtos.ExerciseUpdateDTO;
import com.inatel.Q01.exercises.services.ExerciseService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/exercises")
public class ExerciseController {
    private final ExerciseService exerciseService;

    public ExerciseController(ExerciseService exerciseService) {
        this.exerciseService = exerciseService;
    }

    @GetMapping
    public ResponseEntity<List<ExerciseGetDTO>> getAll() {
        return ResponseEntity.ok(exerciseService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ExerciseGetDTO> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(exerciseService.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ExerciseGetDTO> create(@RequestBody ExerciseCreateDTO dto) {
        return ResponseEntity.ok(exerciseService.create(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ExerciseGetDTO> update(@PathVariable UUID id, @RequestBody ExerciseUpdateDTO dto) {
        var e = exerciseService.getEntityById(id);
        return ResponseEntity.ok(exerciseService.update(e, dto));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        exerciseService.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
