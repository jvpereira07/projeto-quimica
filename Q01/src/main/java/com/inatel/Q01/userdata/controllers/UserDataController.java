package com.inatel.Q01.userdata.controllers;

import com.inatel.Q01.userdata.dtos.UserAnnotationDTO;
import com.inatel.Q01.userdata.dtos.UserExerciseCreateDTO;
import com.inatel.Q01.userdata.dtos.UserExerciseGetDTO;
import com.inatel.Q01.userdata.services.UserDataService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/me")
public class UserDataController {
    private final UserDataService userDataService;

    public UserDataController(UserDataService userDataService) {
        this.userDataService = userDataService;
    }

    private UUID currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return UUID.fromString(auth.getName());
    }

    @GetMapping("/exercises")
    public ResponseEntity<List<UserExerciseGetDTO>> myExercises() {
        return ResponseEntity.ok(userDataService.getExercisesForUser(currentUserId()));
    }

    @PostMapping("/exercises")
    public ResponseEntity<UserExerciseGetDTO> createExercise(@RequestBody UserExerciseCreateDTO dto) {
        return ResponseEntity.ok(userDataService.createExerciseForUser(currentUserId(), dto));
    }

    @GetMapping("/annotations")
    public ResponseEntity<List<UserAnnotationDTO>> myAnnotations() {
        return ResponseEntity.ok(userDataService.getAnnotationsForUser(currentUserId()));
    }

    @PostMapping("/annotations")
    public ResponseEntity<UserAnnotationDTO> createAnnotation(@RequestBody UserAnnotationDTO dto) {
        return ResponseEntity.ok(userDataService.createAnnotationForUser(currentUserId(), dto.getContent()));
    }

    @PutMapping("/annotations/{id}")
    public ResponseEntity<UserAnnotationDTO> updateAnnotation(@PathVariable UUID id, @RequestBody UserAnnotationDTO dto) {
        return ResponseEntity.ok(userDataService.updateAnnotationForUser(currentUserId(), id, dto.getContent()));
    }

    @DeleteMapping("/annotations/{id}")
    public ResponseEntity<Void> deleteAnnotation(@PathVariable UUID id) {
        userDataService.deleteAnnotationForUser(currentUserId(), id);
        return ResponseEntity.noContent().build();
    }
}

