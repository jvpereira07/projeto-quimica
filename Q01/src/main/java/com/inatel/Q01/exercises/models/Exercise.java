package com.inatel.Q01.exercises.models;

import com.inatel.Q01.module.models.File;
import com.inatel.Q01.user.model.Type;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Set;
import java.util.UUID;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(name="exercises")

public class Exercise {
    @Id
    @GeneratedValue(generator = "UUID")
    private UUID id;
    @ManyToOne
    @JoinColumn(name = "list_id")
    private List list;
    private Enum type;
    @Column(length = 4000, nullable = true)
    private String statement;
    @OneToOne
    @JoinColumn(name = "attachment_file_id")
    private File attachment;
    @Column(length = 4000, nullable = true)
    private String resolution;
    @ManyToOne
    @JoinColumn(name = "subject_id")
    private Subject subject;
    @ManyToOne
    @JoinColumn(name = "topic_id")
    private Topic topic;
    @ManyToOne
    @JoinColumn(name = "discipline_id")
    private Discipline discipline;
    @ManyToOne
    @JoinColumn(name = "competence_id")
    private Competence competence;
    private Difficult difficult;

    @OneToMany(mappedBy = "exercise", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<Answer> answers;

    @OneToMany(mappedBy = "exercise", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<CorrectAnswer> correctAnswers;

}
