package com.inatel.Q01.user.service;

import com.inatel.Q01.user.dto.UserAdminCreateDTO;
import com.inatel.Q01.user.dto.UserAdminUpdateDTO;
import com.inatel.Q01.user.dto.UserSummaryDTO;
import com.inatel.Q01.user.model.User;
import com.inatel.Q01.user.repository.UserRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class UserAdminService {
    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    public UserAdminService(UserRepository userRepository, BCryptPasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserSummaryDTO> getAll() {
        return userRepository.findAll().stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public UserSummaryDTO getSummary(UUID id) {
        return toSummary(getEntityById(id));
    }

    @Transactional(readOnly = true)
    public User getEntityById(UUID id) {
        return userRepository.findById(id).orElseThrow(() -> new RuntimeException("user not found"));
    }

    @Transactional
    public UserSummaryDTO create(UserAdminCreateDTO dto) {
        validateUnique(null, dto.getUsername(), dto.getEmail());
        User user = new User();
        apply(user, dto.getUsername(), dto.getEmail(), dto.getPassword(), dto.getType(), dto.getActive());
        if (user.getType() == null) {
            user.setType(com.inatel.Q01.user.model.Type.DEFAULT);
        }
        if (dto.getPassword() == null || dto.getPassword().isBlank()) {
            throw new RuntimeException("password required");
        }
        user.setPassword(passwordEncoder.encode(dto.getPassword()));
        return toSummary(userRepository.save(user));
    }

    @Transactional
    public UserSummaryDTO update(UUID id, UserAdminUpdateDTO dto) {
        User user = getEntityById(id);
        validateUnique(user.getId(), dto.getUsername(), dto.getEmail());
        apply(user, dto.getUsername(), dto.getEmail(), dto.getPassword(), dto.getType(), dto.getActive());
        if (dto.getPassword() != null && !dto.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(dto.getPassword()));
        }
        return toSummary(userRepository.save(user));
    }

    @Transactional
    public void deactivate(UUID id) {
        User user = getEntityById(id);
        user.setActive(false);
        userRepository.save(user);
    }

    private void apply(User user, String username, String email, String password, com.inatel.Q01.user.model.Type type, Boolean active) {
        if (username != null && !username.isBlank()) {
            user.setUsername(username);
        }
        if (email != null && !email.isBlank()) {
            user.setEmail(email);
        }
        if (type != null) {
            user.setType(type);
        }
        if (active != null) {
            user.setActive(active);
        }
    }

    private void validateUnique(UUID currentId, String username, String email) {
        if (username != null && !username.isBlank()) {
            userRepository.findByUsername(username).ifPresent(existing -> {
                if (currentId == null || !existing.getId().equals(currentId)) {
                    throw new RuntimeException("username already in use");
                }
            });
        }
        if (email != null && !email.isBlank()) {
            userRepository.findByEmail(email).ifPresent(existing -> {
                if (currentId == null || !existing.getId().equals(currentId)) {
                    throw new RuntimeException("email already in use");
                }
            });
        }
    }

    private UserSummaryDTO toSummary(User user) {
        return new UserSummaryDTO(user.getId(), user.getUsername(), user.getEmail(), user.getType(), user.isActive());
    }
}
