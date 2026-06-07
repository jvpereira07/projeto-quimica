package com.inatel.Q01.exercises.mappers;

import com.inatel.Q01.exercises.dtos.ExerciseCreateDTO;
import com.inatel.Q01.exercises.dtos.ExerciseGetDTO;
import com.inatel.Q01.exercises.dtos.ExerciseUpdateDTO;
import com.inatel.Q01.exercises.models.Exercise;
import com.inatel.Q01.exercises.models.Subject;
import com.inatel.Q01.exercises.models.Topic;
import com.inatel.Q01.exercises.models.Discipline;
import com.inatel.Q01.exercises.models.Competence;
import com.inatel.Q01.exercises.models.Difficult;
import com.inatel.Q01.module.models.File;
import com.inatel.Q01.exercises.dtos.AnswerDTO;
import com.inatel.Q01.exercises.models.Answer;
import com.inatel.Q01.exercises.models.CorrectAnswer;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
public final class ExerciseMapper {

    private ExerciseMapper() {}

    public static ExerciseGetDTO toGetDTO(Exercise exercise) {
        if (exercise == null) return null;
        
        boolean isAdmin = false;
        try {
            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if (auth != null) {
                isAdmin = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
            }
        } catch (Exception ignored) {}

        final boolean showCorrect = isAdmin;

        List<AnswerDTO> alts = exercise.getAnswers() == null ? List.of() : exercise.getAnswers().stream()
                .map(a -> {
                    boolean correct = showCorrect && exercise.getCorrectAnswers() != null &&
                            exercise.getCorrectAnswers().stream().anyMatch(ca -> ca.getAnswer() != null && ca.getAnswer().getId().equals(a.getId()));
                    return new AnswerDTO(a.getId(), a.getText(), correct);
                })
                .sorted(java.util.Comparator.comparing(AnswerDTO::getId, java.util.Comparator.nullsFirst(java.util.Comparator.naturalOrder())))
                .toList();

        return new ExerciseGetDTO(
                exercise.getId(),
                toListId(exercise.getList()),
                exercise.getType() == null ? null : exercise.getType().toString(),
                exercise.getStatement(),
                toAttachmentId(exercise.getAttachment()),
                showCorrect ? exercise.getResolution() : null,
                toSubjectId(exercise.getSubject()),
                toTopicId(exercise.getTopic()),
                toDisciplineId(exercise.getDiscipline()),
                toCompetenceId(exercise.getCompetence()),
                exercise.getDifficult() == null ? null : exercise.getDifficult().name(),
                alts
        );
    }

    public static List<ExerciseGetDTO> toGetDTOList(List<Exercise> exercises) {
        return exercises == null ? List.of() : exercises.stream().map(ExerciseMapper::toGetDTO).toList();
    }

    public static Exercise toEntity(ExerciseCreateDTO dto) {
        if (dto == null) return null;
        Exercise e = new Exercise();
        e.setList(toList(dto.getListId()));
        // type is a raw Enum in the model; skip setting it to avoid coupling
        e.setStatement(dto.getStatement());
        e.setAttachment(toFile(dto.getAttachmentId()));
        e.setResolution(dto.getResolution());
        if (dto.getDifficult() != null) {
            try {
                e.setDifficult(Difficult.valueOf(dto.getDifficult()));
            } catch (Exception ignored) {}
        }
        return e;
    }

    public static void updateEntity(Exercise e, ExerciseUpdateDTO dto) {
        if (e == null || dto == null) return;
        if (dto.getListId() != null) e.setList(toList(dto.getListId()));
        if (dto.getStatement() != null) e.setStatement(dto.getStatement());
        if (dto.getAttachmentId() != null) e.setAttachment(toFile(dto.getAttachmentId()));
        if (dto.getResolution() != null) e.setResolution(dto.getResolution());
        if (dto.getDifficult() != null) {
            try { e.setDifficult(Difficult.valueOf(dto.getDifficult())); } catch (Exception ignored) {}
        }
    }

    private static UUID toListId(com.inatel.Q01.exercises.models.List list) { return list == null ? null : list.getId(); }
    private static UUID toSubjectId(Subject s) { return s == null ? null : s.getId(); }
    private static UUID toTopicId(Topic t) { return t == null ? null : t.getId(); }
    private static UUID toDisciplineId(Discipline d) { return d == null ? null : d.getId(); }
    private static UUID toCompetenceId(Competence c) { return c == null ? null : c.getId(); }
    private static UUID toAttachmentId(File f) { return f == null ? null : f.getId(); }

    private static com.inatel.Q01.exercises.models.List toList(UUID id) { if (id == null) return null; var l = new com.inatel.Q01.exercises.models.List(); l.setId(id); return l; }
    private static Subject toSubject(UUID id) { if (id == null) return null; var s = new Subject(); s.setId(id); return s; }
    private static Topic toTopic(UUID id) { if (id == null) return null; var t = new Topic(); t.setId(id); return t; }
    private static Discipline toDiscipline(UUID id) { if (id == null) return null; var d = new Discipline(); d.setId(id); return d; }
    private static Competence toCompetence(UUID id) { if (id == null) return null; var c = new Competence(); c.setId(id); return c; }
    private static File toFile(UUID id) { if (id == null) return null; var f = new File(); f.setId(id); return f; }
}
