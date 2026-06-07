package com.inatel.Q01.user.dto;

import com.inatel.Q01.user.model.Type;

public class UserAdminUpdateDTO {
    private String username;
    private String email;
    private String password;
    private Type type;
    private Boolean active;

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public Type getType() { return type; }
    public void setType(Type type) { this.type = type; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
}
