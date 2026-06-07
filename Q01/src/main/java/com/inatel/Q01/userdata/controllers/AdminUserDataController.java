package com.inatel.Q01.userdata.controllers;

import com.inatel.Q01.userdata.dtos.UserAnnotationDTO;
import com.inatel.Q01.userdata.dtos .UserExerciseGetDTO;
import com.inatel.Q01.userdata.dtos.UserSummaryDTO;
import com.inatel.Q01.userdata.services.UserDataService;
import com.inatel.Q01.user.repository.UserRepository;
import com.inatel.Q01.user.model.User;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserDataController {
    private final UserDataService userDataService;
    private final UserRepository userRepository;

    public AdminUserDataController(UserDataService userDataService, UserRepository userRepository) {
        this.userDataService = userDataService;
        this.userRepository = userRepository;
    }

    @GetMapping("/{userId}/summary")
    public ResponseEntity<UserSummaryDTO> getUserSummary(@PathVariable UUID userId) {
        User user = userRepository.findByIdAndActiveTrue(userId).orElseThrow(() -> new RuntimeException("user not found"));
        return ResponseEntity.ok(new UserSummaryDTO(user.getId(), user.getUsername(), user.getEmail(), user.getType().name(), user.isActive()));
    }

    @GetMapping("/{userId}/exercises")
    public ResponseEntity<List<UserExerciseGetDTO>> getUserExercises(@PathVariable UUID userId) {
        return ResponseEntity.ok(userDataService.getExercisesForUser(userId));
    }

    @GetMapping("/{userId}/annotations")
    public ResponseEntity<List<UserAnnotationDTO>> getUserAnnotations(@PathVariable UUID userId) {
        return ResponseEntity.ok(userDataService.getAnnotationsForUser(userId));
    }
}
