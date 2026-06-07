package com.inatel.Q01.userdata.dtos;

import java.util.UUID;

public class UserAnnotationDTO {
    private UUID id;
    private String content;

    public UserAnnotationDTO() {
    }

    public UserAnnotationDTO(UUID id, String content) {
        this.id = id;
        this.content = content;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }
}
