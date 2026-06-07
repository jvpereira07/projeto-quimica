package com.inatel.Q01.config;

import com.inatel.Q01.user.model.Type;
import com.inatel.Q01.user.model.User;
import com.inatel.Q01.user.repository.UserRepository;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Optional;

@Configuration
public class AdminConfig implements CommandLineRunner {

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    @Value("${admin.email:admin@example.com}")
    private String adminEmail;
    @Value("${admin.password:admin}")
    private String adminPassword;

    public AdminConfig(UserRepository userRepository, BCryptPasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        Optional<User> maybe = userRepository.findByUsername("admin");
        if (maybe.isEmpty()) {
            User user = new User();
            user.setUsername("admin");
            user.setEmail(adminEmail);
            user.setPassword(passwordEncoder.encode(adminPassword));
            user.setType(Type.ADMIN);
            user.setActive(true);
            userRepository.save(user);
        }
    }
}
