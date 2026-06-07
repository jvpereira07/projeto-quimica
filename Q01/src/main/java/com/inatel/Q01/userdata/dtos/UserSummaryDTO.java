package com.inatel.Q01.userdata.dtos;

import java.util.UUID;

public record UserSummaryDTO(UUID id, String username, String email, String type, boolean active) {
}
