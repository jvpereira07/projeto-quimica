package com.inatel.Q01.userdata.models;

import com.inatel.Q01.exercises.models.Answer;
import com.inatel.Q01.exercises.models.Exercise;
import com.inatel.Q01.user.model.User;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name="user_exercises")

public class UserExercise {
    @Id
    @GeneratedValue(generator = "UUID")
    private UUID id;
    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;
    @ManyToOne
    @JoinColumn(name = "exercise_id")
    private Exercise exercise;
    private Boolean isCorrect;
    @ManyToOne
    @JoinColumn(name = "answer_id")
    private Answer answer;
    private Instant answeredAt;
}

