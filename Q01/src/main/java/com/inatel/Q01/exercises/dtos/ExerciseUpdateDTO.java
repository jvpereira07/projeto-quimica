package com.inatel.Q01.exercises.dtos;

import java.util.UUID;
import java.util.List;

public class ExerciseUpdateDTO {
    private UUID listId;
    private String type;
    private String statement;
    private UUID attachmentId;
    private String resolution;
    private String subjectId;
    private String topicId;
    private String disciplineId;
    private String competenceId;
    private String difficult;
    private List<AnswerDTO> alternatives;

    public UUID getListId() { return listId; }
    public void setListId(UUID listId) { this.listId = listId; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getStatement() { return statement; }
    public void setStatement(String statement) { this.statement = statement; }
    public UUID getAttachmentId() { return attachmentId; }
    public void setAttachmentId(UUID attachmentId) { this.attachmentId = attachmentId; }
    public String getResolution() { return resolution; }
    public void setResolution(String resolution) { this.resolution = resolution; }
    public String getSubjectId() { return subjectId; }
    public void setSubjectId(String subjectId) { this.subjectId = subjectId; }
    public String getTopicId() { return topicId; }
    public void setTopicId(String topicId) { this.topicId = topicId; }
    public String getDisciplineId() { return disciplineId; }
    public void setDisciplineId(String disciplineId) { this.disciplineId = disciplineId; }
    public String getCompetenceId() { return competenceId; }
    public void setCompetenceId(String competenceId) { this.competenceId = competenceId; }
    public String getDifficult() { return difficult; }
    public void setDifficult(String difficult) { this.difficult = difficult; }
    public List<AnswerDTO> getAlternatives() { return alternatives; }
    public void setAlternatives(List<AnswerDTO> alternatives) { this.alternatives = alternatives; }
}
