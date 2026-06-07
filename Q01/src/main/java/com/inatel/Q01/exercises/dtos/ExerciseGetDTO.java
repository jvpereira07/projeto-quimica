package com.inatel.Q01.exercises.dtos;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ExerciseGetDTO {
    private UUID id;
    private UUID listId;
    private String type;
    private String statement;
    private UUID attachmentId;
    private String resolution;
    private UUID subjectId;
    private UUID topicId;
    private UUID disciplineId;
    private UUID competenceId;
    private String difficult;
    private List<AnswerDTO> alternatives;
}
