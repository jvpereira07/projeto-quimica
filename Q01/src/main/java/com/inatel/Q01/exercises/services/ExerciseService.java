package com.inatel.Q01.exercises.services;

import com.inatel.Q01.exercises.dtos.ExerciseCreateDTO;
import com.inatel.Q01.exercises.dtos.ExerciseGetDTO;
import com.inatel.Q01.exercises.dtos.ExerciseUpdateDTO;
import com.inatel.Q01.exercises.mappers.ExerciseMapper;
import com.inatel.Q01.exercises.models.Exercise;
import com.inatel.Q01.exercises.repositories.ExerciseRepository;
import com.inatel.Q01.exercises.models.Subject;
import com.inatel.Q01.exercises.models.Topic;
import com.inatel.Q01.exercises.models.Discipline;
import com.inatel.Q01.exercises.models.Answer;
import com.inatel.Q01.exercises.models.CorrectAnswer;
import com.inatel.Q01.exercises.dtos.AnswerDTO;
import com.inatel.Q01.exercises.repositories.SubjectRepository;
import com.inatel.Q01.exercises.repositories.TopicRepository;
import com.inatel.Q01.exercises.repositories.DisciplineRepository;
import com.inatel.Q01.exercises.repositories.CompetenceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.HashSet;

@Service
public class ExerciseService {
    private final ExerciseRepository exerciseRepository;
    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;
    private final DisciplineRepository disciplineRepository;
    private final CompetenceRepository competenceRepository;

    public ExerciseService(ExerciseRepository exerciseRepository, SubjectRepository subjectRepository, TopicRepository topicRepository, DisciplineRepository disciplineRepository, CompetenceRepository competenceRepository) {
        this.exerciseRepository = exerciseRepository;
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
        this.disciplineRepository = disciplineRepository;
        this.competenceRepository = competenceRepository;
    }

    @Transactional(readOnly = true)
    public List<ExerciseGetDTO> getAll() {
        List<Exercise> exercises = exerciseRepository.findAllWithAnswers();
        return ExerciseMapper.toGetDTOList(exercises);
    }

    @Transactional
    public ExerciseGetDTO create(ExerciseCreateDTO dto) {
        Exercise e = ExerciseMapper.toEntity(dto);
        if (dto.getSubjectId() != null) {
            e.setSubject(resolveSubject(dto.getSubjectId()));
        }
        if (dto.getTopicId() != null) {
            e.setTopic(resolveTopic(dto.getTopicId()));
        }
        if (dto.getDisciplineId() != null) {
            e.setDiscipline(resolveDiscipline(dto.getDisciplineId()));
        }
        if (dto.getCompetenceId() != null) {
            e.setCompetence(resolveCompetence(dto.getCompetenceId()));
        }
        e.setAnswers(new HashSet<>());
        e.setCorrectAnswers(new HashSet<>());
        if (dto.getAlternatives() != null) {
            for (AnswerDTO altDto : dto.getAlternatives()) {
                Answer a = new Answer();
                a.setExercise(e);
                a.setText(altDto.getText());
                e.getAnswers().add(a);
                if (altDto.isCorrect()) {
                    CorrectAnswer ca = new CorrectAnswer();
                    ca.setExercise(e);
                    ca.setAnswer(a);
                    e.getCorrectAnswers().add(ca);
                }
            }
        }
        return ExerciseMapper.toGetDTO(exerciseRepository.save(e));
    }

    @Transactional
    public ExerciseGetDTO update(Exercise exercise, ExerciseUpdateDTO dto) {
        ExerciseMapper.updateEntity(exercise, dto);
        if (dto.getSubjectId() != null) {
            exercise.setSubject(resolveSubject(dto.getSubjectId()));
        }
        if (dto.getTopicId() != null) {
            exercise.setTopic(resolveTopic(dto.getTopicId()));
        }
        if (dto.getDisciplineId() != null) {
            exercise.setDiscipline(resolveDiscipline(dto.getDisciplineId()));
        }
        if (dto.getCompetenceId() != null) {
            exercise.setCompetence(resolveCompetence(dto.getCompetenceId()));
        }
        if (exercise.getCorrectAnswers() != null) {
            exercise.getCorrectAnswers().clear();
        } else {
            exercise.setCorrectAnswers(new HashSet<>());
        }
        if (exercise.getAnswers() != null) {
            exercise.getAnswers().clear();
        } else {
            exercise.setAnswers(new HashSet<>());
        }
        if (dto.getAlternatives() != null) {
            for (AnswerDTO altDto : dto.getAlternatives()) {
                Answer a = new Answer();
                a.setExercise(exercise);
                a.setText(altDto.getText());
                exercise.getAnswers().add(a);
                if (altDto.isCorrect()) {
                    CorrectAnswer ca = new CorrectAnswer();
                    ca.setExercise(exercise);
                    ca.setAnswer(a);
                    exercise.getCorrectAnswers().add(ca);
                }
            }
        }
        return ExerciseMapper.toGetDTO(exerciseRepository.save(exercise));
    }

    private Subject resolveSubject(String subjectIdOrName) {
        if (subjectIdOrName == null || subjectIdOrName.isBlank()) {
            return null;
        }
        try {
            UUID id = UUID.fromString(subjectIdOrName.trim());
            return subjectRepository.findById(id).orElseGet(() -> getOrCreateSubjectByName(subjectIdOrName));
        } catch (IllegalArgumentException e) {
            return getOrCreateSubjectByName(subjectIdOrName);
        }
    }

    private Subject getOrCreateSubjectByName(String name) {
        String trimmed = name.trim();
        return subjectRepository.findByNameIgnoreCase(trimmed)
                .orElseGet(() -> {
                    Subject s = new Subject();
                    s.setName(trimmed);
                    return subjectRepository.save(s);
                });
    }

    private Topic resolveTopic(String topicIdOrName) {
        if (topicIdOrName == null || topicIdOrName.isBlank()) {
            return null;
        }
        try {
            UUID id = UUID.fromString(topicIdOrName.trim());
            return topicRepository.findById(id).orElseGet(() -> getOrCreateTopicByName(topicIdOrName));
        } catch (IllegalArgumentException e) {
            return getOrCreateTopicByName(topicIdOrName);
        }
    }

    private Topic getOrCreateTopicByName(String name) {
        String trimmed = name.trim();
        return topicRepository.findByNameIgnoreCase(trimmed)
                .orElseGet(() -> {
                    Topic t = new Topic();
                    t.setName(trimmed);
                    return topicRepository.save(t);
                });
    }

    private Discipline resolveDiscipline(String disciplineIdOrName) {
        if (disciplineIdOrName == null || disciplineIdOrName.isBlank()) {
            return null;
        }
        try {
            UUID id = UUID.fromString(disciplineIdOrName.trim());
            return disciplineRepository.findById(id).orElseGet(() -> getOrCreateDisciplineByName(disciplineIdOrName));
        } catch (IllegalArgumentException e) {
            return getOrCreateDisciplineByName(disciplineIdOrName);
        }
    }

    private Discipline getOrCreateDisciplineByName(String name) {
        String trimmed = name.trim();
        return disciplineRepository.findByNameIgnoreCase(trimmed)
                .orElseGet(() -> {
                    Discipline d = new Discipline();
                    d.setName(trimmed);
                    return disciplineRepository.save(d);
                });
    }

    private com.inatel.Q01.exercises.models.Competence resolveCompetence(String competenceIdOrName) {
        if (competenceIdOrName == null || competenceIdOrName.isBlank()) {
            return null;
        }
        try {
            UUID id = UUID.fromString(competenceIdOrName.trim());
            return competenceRepository.findById(id).orElseGet(() -> getOrCreateCompetenceByName(competenceIdOrName));
        } catch (IllegalArgumentException e) {
            return getOrCreateCompetenceByName(competenceIdOrName);
        }
    }

    private com.inatel.Q01.exercises.models.Competence getOrCreateCompetenceByName(String name) {
        String trimmed = name.trim();
        return competenceRepository.findByNameIgnoreCase(trimmed)
                .orElseGet(() -> {
                    com.inatel.Q01.exercises.models.Competence c = new com.inatel.Q01.exercises.models.Competence();
                    c.setName(trimmed);
                    return competenceRepository.save(c);
                });
    }

    @Transactional(readOnly = true)
    public Exercise getEntityById(UUID id) {
        return exerciseRepository.findByIdWithAnswers(id).orElseThrow(() -> new RuntimeException("Exercise not found"));
    }

    @Transactional(readOnly = true)
    public ExerciseGetDTO getById(UUID id) {
        Exercise e = getEntityById(id);
        return ExerciseMapper.toGetDTO(e);
    }

    @Transactional
    public void deleteById(UUID id) {
        if (!exerciseRepository.existsById(id)) throw new RuntimeException("Exercise not found");
        exerciseRepository.deleteById(id);
    }
}
