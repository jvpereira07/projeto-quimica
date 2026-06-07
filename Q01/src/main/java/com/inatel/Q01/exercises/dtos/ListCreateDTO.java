package com.inatel.Q01.exercises.dtos;

import java.time.Instant;
import java.util.UUID;

public class ListCreateDTO {
    private String title;
    private String description;
    private UUID moduleId;
    private String disciplineId;
    private UUID subjectId;
    private String difficulty;
    private Instant deadline;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public UUID getModuleId() { return moduleId; }
    public void setModuleId(UUID moduleId) { this.moduleId = moduleId; }

    public String getDisciplineId() { return disciplineId; }
    public void setDisciplineId(String disciplineId) { this.disciplineId = disciplineId; }

    public UUID getSubjectId() { return subjectId; }
    public void setSubjectId(UUID subjectId) { this.subjectId = subjectId; }

    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }

    public Instant getDeadline() { return deadline; }
    public void setDeadline(Instant deadline) { this.deadline = deadline; }
}
