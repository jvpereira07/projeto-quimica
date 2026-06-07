package com.inatel.Q01.userdata.dtos;

import java.time.Instant;
import java.util.UUID;

public class UserExerciseGetDTO {
    private UUID id;
    private UUID exerciseId;
    private Boolean isCorrect;
    private UUID answerId;
    private Instant answeredAt;

    public UserExerciseGetDTO() {
    }

    public UserExerciseGetDTO(UUID id, UUID exerciseId, Boolean isCorrect, UUID answerId, Instant answeredAt) {
        this.id = id;
        this.exerciseId = exerciseId;
        this.isCorrect = isCorrect;
        this.answerId = answerId;
        this.answeredAt = answeredAt;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getExerciseId() {
        return exerciseId;
    }

    public void setExerciseId(UUID exerciseId) {
        this.exerciseId = exerciseId;
    }

    public Boolean getIsCorrect() {
        return isCorrect;
    }

    public void setIsCorrect(Boolean isCorrect) {
        this.isCorrect = isCorrect;
    }

    public UUID getAnswerId() {
        return answerId;
    }

    public void setAnswerId(UUID answerId) {
        this.answerId = answerId;
    }

    public Instant getAnsweredAt() {
        return answeredAt;
    }

    public void setAnsweredAt(Instant answeredAt) {
        this.answeredAt = answeredAt;
    }
}
