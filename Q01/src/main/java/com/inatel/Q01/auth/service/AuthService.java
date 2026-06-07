package com.inatel.Q01.auth.service;

import com.inatel.Q01.auth.dto.AuthRequest;
import com.inatel.Q01.auth.dto.AuthResponse;
import com.inatel.Q01.auth.dto.RefreshRequest;
import com.inatel.Q01.auth.dto.ResetPasswordRequest;
import com.inatel.Q01.auth.dto.LogoutRequest;
import com.inatel.Q01.user.model.User;
import com.inatel.Q01.user.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    private final BCryptPasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final UserRepository userRepository;
    private final StringRedisTemplate redisTemplate;

    @Value("${token.access.duration:3600}")
    private long expiresIn;
    @Value("${token.refresh.days:7}")
    private int refreshDays;

    public AuthService(BCryptPasswordEncoder passwordEncoder, JwtEncoder jwtEncoder, UserRepository userRepository, StringRedisTemplate redisTemplate) {
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.userRepository = userRepository;
        this.redisTemplate = redisTemplate;
    }

    public AuthResponse login(AuthRequest request) {
        User user = userRepository.findByEmailAndActiveTrue(request.email()).orElseThrow(() -> new RuntimeException("email not found"));
        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new RuntimeException("invalid credentials");
        }
        String accessToken = generateAccessToken(user);
        String refreshToken = generateRefreshToken(user);
        return new AuthResponse(accessToken, expiresIn, refreshToken, refreshDays, user.getId(), user.getUsername(), user.getEmail(), user.getType().name());
    }

    private String generateAccessToken(User user) {
        var now = Instant.now();
        var claims = JwtClaimsSet.builder()
                .issuer("q01")
                .subject(user.getId().toString())
                .claim("roles", List.of(user.getType().name()))
                .issuedAt(now)
                .expiresAt(now.plusSeconds(expiresIn))
                .build();
        return jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }

    private String generateRefreshToken(User user) {
        String refreshToken = UUID.randomUUID().toString();
        redisTemplate.opsForValue().set(refreshToken, user.getId().toString(), Duration.ofDays(refreshDays));
        return refreshToken;
    }

    public AuthResponse refresh(RefreshRequest request) {
        String userId = redisTemplate.opsForValue().get(request.refreshToken());
        if (userId == null) throw new RuntimeException("invalid refresh token");
        UUID id = UUID.fromString(userId);
        User user = userRepository.findByIdAndActiveTrue(id).orElseThrow(() -> new RuntimeException("user not found"));
        String accessToken = generateAccessToken(user);
        // rotate refresh token
        redisTemplate.delete(request.refreshToken());
        String newRefresh = generateRefreshToken(user);
        return new AuthResponse(accessToken, expiresIn, newRefresh, refreshDays, user.getId(), user.getUsername(), user.getEmail(), user.getType().name());
    }

    public void logout(LogoutRequest request) {
        redisTemplate.delete(request.refreshToken());
    }

    public void resetPassword(ResetPasswordRequest request) {
        Optional<User> o = userRepository.findByEmailAndActiveTrue(request.email());
        if (o.isEmpty()) throw new RuntimeException("user not found");
        User user = o.get();
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }
}
