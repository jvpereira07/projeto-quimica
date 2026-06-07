package com.inatel.Q01.auth.dto;

public record ResetPasswordRequest(String email, String newPassword) {
}
