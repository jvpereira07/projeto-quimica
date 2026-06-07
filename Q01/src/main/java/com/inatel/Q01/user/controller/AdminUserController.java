package com.inatel.Q01.user.controller;

import com.inatel.Q01.user.dto.UserAdminCreateDTO;
import com.inatel.Q01.user.dto.UserAdminUpdateDTO;
import com.inatel.Q01.user.dto.UserSummaryDTO;
import com.inatel.Q01.user.service.UserAdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {
    private final UserAdminService userAdminService;

    public AdminUserController(UserAdminService userAdminService) {
        this.userAdminService = userAdminService;
    }

    @GetMapping
    public ResponseEntity<List<UserSummaryDTO>> list() {
        return ResponseEntity.ok(userAdminService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserSummaryDTO> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(userAdminService.getSummary(id));
    }

    @GetMapping("/{id}/summary")
    public ResponseEntity<UserSummaryDTO> summary(@PathVariable UUID id) {
        return ResponseEntity.ok(userAdminService.getSummary(id));
    }

    @PostMapping
    public ResponseEntity<UserSummaryDTO> create(@RequestBody UserAdminCreateDTO dto) {
        return ResponseEntity.ok(userAdminService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserSummaryDTO> update(@PathVariable UUID id, @RequestBody UserAdminUpdateDTO dto) {
        return ResponseEntity.ok(userAdminService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        userAdminService.deactivate(id);
        return ResponseEntity.noContent().build();
    }
}
