package com.inatel.Q01.user.dto;

import com.inatel.Q01.user.model.Type;

import java.util.UUID;

public class UserSummaryDTO {
    private UUID id;
    private String username;
    private String email;
    private Type type;
    private boolean active;

    public UserSummaryDTO() {}

    public UserSummaryDTO(UUID id, String username, String email, Type type, boolean active) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.type = type;
        this.active = active;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public Type getType() { return type; }
    public void setType(Type type) { this.type = type; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
