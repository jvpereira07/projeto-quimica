package com.inatel.Q01.auth.dto;

import java.util.UUID;

public record AuthResponse(String accessToken, long expiresIn, String refreshToken, int expiresRefreshDays, UUID userId, String username, String email, String type) {
}
