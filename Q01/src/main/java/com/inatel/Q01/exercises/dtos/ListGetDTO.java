package com.inatel.Q01.exercises.dtos;

import java.time.Instant;
import java.util.UUID;

public class ListGetDTO {
    private UUID id;
    private String title;
    private String description;
    private UUID moduleId;
    private UUID disciplineId;
    private UUID subjectId;
    private String difficulty;
    private Instant deadline;

    public ListGetDTO() {}

    public ListGetDTO(UUID id, String title, String description, UUID moduleId, UUID disciplineId, UUID subjectId, String difficulty, Instant deadline) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.moduleId = moduleId;
        this.disciplineId = disciplineId;
        this.subjectId = subjectId;
        this.difficulty = difficulty;
        this.deadline = deadline;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public UUID getModuleId() { return moduleId; }
    public void setModuleId(UUID moduleId) { this.moduleId = moduleId; }

    public UUID getDisciplineId() { return disciplineId; }
    public void setDisciplineId(UUID disciplineId) { this.disciplineId = disciplineId; }

    public UUID getSubjectId() { return subjectId; }
    public void setSubjectId(UUID subjectId) { this.subjectId = subjectId; }

    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }

    public Instant getDeadline() { return deadline; }
    public void setDeadline(Instant deadline) { this.deadline = deadline; }
}
