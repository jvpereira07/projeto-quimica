package com.inatel.Q01.userdata.dtos;

import java.util.UUID;

public class UserExerciseCreateDTO {
    private UUID exerciseId;
    private UUID answerId;
    private Boolean isCorrect;

    public UUID getExerciseId() { return exerciseId; }
    public void setExerciseId(UUID exerciseId) { this.exerciseId = exerciseId; }
    public UUID getAnswerId() { return answerId; }
    public void setAnswerId(UUID answerId) { this.answerId = answerId; }
    public Boolean getIsCorrect() { return isCorrect; }
    public void setIsCorrect(Boolean isCorrect) { this.isCorrect = isCorrect; }
}
