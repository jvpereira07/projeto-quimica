package com.inatel.Q01.userdata.services;

import com.inatel.Q01.user.model.User;
import com.inatel.Q01.user.repository.UserRepository;
import com.inatel.Q01.userdata.dtos.UserAnnotationDTO;
import com.inatel.Q01.userdata.dtos.UserExerciseCreateDTO;
import com.inatel.Q01.userdata.dtos.UserExerciseGetDTO;
import com.inatel.Q01.userdata.models.UserAnnotation;
import com.inatel.Q01.userdata.models.UserExercise;
import com.inatel.Q01.userdata.repositories.UserAnnotationRepository;
import com.inatel.Q01.userdata.repositories.UserExerciseRepository;
import com.inatel.Q01.exercises.models.Exercise;
import com.inatel.Q01.exercises.models.Answer;
import com.inatel.Q01.exercises.repositories.ExerciseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class UserDataService {
    private final UserExerciseRepository userExerciseRepository;
    private final UserAnnotationRepository userAnnotationRepository;
    private final UserRepository userRepository;
    private final ExerciseRepository exerciseRepository;

    public UserDataService(UserExerciseRepository userExerciseRepository, UserAnnotationRepository userAnnotationRepository, UserRepository userRepository, ExerciseRepository exerciseRepository) {
        this.userExerciseRepository = userExerciseRepository;
        this.userAnnotationRepository = userAnnotationRepository;
        this.userRepository = userRepository;
        this.exerciseRepository = exerciseRepository;
    }

    @Transactional(readOnly = true)
    public List<UserExerciseGetDTO> getExercisesForUser(UUID userId) {
        return userExerciseRepository.findByUserId(userId).stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Transactional
    public UserExerciseGetDTO createExerciseForUser(UUID userId, UserExerciseCreateDTO dto) {
        User user = userRepository.findByIdAndActiveTrue(userId).orElseThrow(() -> new RuntimeException("user not found"));
        Exercise exercise = exerciseRepository.findById(dto.getExerciseId()).orElseThrow(() -> new RuntimeException("exercise not found"));
        UserExercise ue = new UserExercise();
        ue.setUser(user);
        ue.setExercise(exercise);
        
        boolean correct = false;
        if (dto.getAnswerId() != null) {
            correct = exercise.getCorrectAnswers() != null &&
                    exercise.getCorrectAnswers().stream().anyMatch(ca -> ca.getAnswer() != null && ca.getAnswer().getId().equals(dto.getAnswerId()));
        } else if (dto.getIsCorrect() != null) {
            correct = dto.getIsCorrect();
        }
        ue.setIsCorrect(correct);

        if (dto.getAnswerId() != null) {
            Answer a = new Answer();
            a.setId(dto.getAnswerId());
            ue.setAnswer(a);
        }
        ue.setAnsweredAt(Instant.now());
        return toDTO(userExerciseRepository.save(ue));
    }

    @Transactional(readOnly = true)
    public List<UserAnnotationDTO> getAnnotationsForUser(UUID userId) {
        return userAnnotationRepository.findByUserId(userId).stream().map(a -> new UserAnnotationDTO(a.getId(), a.getContent())).collect(Collectors.toList());
    }

    @Transactional
    public UserAnnotationDTO createAnnotationForUser(UUID userId, String content) {
        User user = userRepository.findByIdAndActiveTrue(userId).orElseThrow(() -> new RuntimeException("user not found"));
        UserAnnotation a = new UserAnnotation();
        a.setUser(user);
        a.setContent(content);
        return new UserAnnotationDTO(userAnnotationRepository.save(a).getId(), content);
    }

    @Transactional
    public UserAnnotationDTO updateAnnotationForUser(UUID userId, UUID annotationId, String content) {
        UserAnnotation annotation = userAnnotationRepository.findByIdAndUserId(annotationId, userId)
                .orElseThrow(() -> new RuntimeException("annotation not found"));
        annotation.setContent(content);
        return new UserAnnotationDTO(userAnnotationRepository.save(annotation).getId(), annotation.getContent());
    }

    @Transactional
    public void deleteAnnotationForUser(UUID userId, UUID annotationId) {
        UserAnnotation annotation = userAnnotationRepository.findByIdAndUserId(annotationId, userId)
                .orElseThrow(() -> new RuntimeException("annotation not found"));
        userAnnotationRepository.delete(annotation);
    }

    private UserExerciseGetDTO toDTO(UserExercise ue) {
        return new UserExerciseGetDTO(ue.getId(), ue.getExercise() == null ? null : ue.getExercise().getId(), ue.getIsCorrect(), ue.getAnswer() == null ? null : ue.getAnswer().getId(), ue.getAnsweredAt());
    }
}

