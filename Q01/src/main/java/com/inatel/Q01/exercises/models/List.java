package com.inatel.Q01.exercises.models;

import com.inatel.Q01.module.models.Module;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.Id;
import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.OneToMany;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name="lists")
public class List {
    @Id
    @GeneratedValue(generator = "UUID")
    private UUID id;
    @ManyToOne
    @JoinColumn(name = "module_id")
    private Module module;
    @Column(length = 200, nullable = false)
    private String title;
    @ManyToOne
    @JoinColumn(name = "discipline_id")
    private Discipline discipline;
    @ManyToOne
    @JoinColumn(name = "subject_id")
    private Subject subject;
    private Instant deadline;
    @Column(length = 2000, nullable = true)
    private String description;
    private Difficult difficulty;
    @OneToMany(mappedBy = "list")
    private Set<Exercise> exercises;


}
