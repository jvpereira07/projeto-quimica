package com.inatel.Q01.module.models;

import com.inatel.Q01.exercises.models.Subject;
import com.inatel.Q01.exercises.models.Topic;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Set;
import java.util.UUID;
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name="contents")
public class Content {
    @Id
    @GeneratedValue(generator = "UUID")
    private UUID id;
    @Column(length = 150, nullable = false)
    private String name;
    @Column(length = 2048, nullable = true)
    private String text;
    @Column(length = 1024, nullable = true)
    private String description;
    @ManyToMany
    @JoinTable(
            name = "content_files",
            joinColumns = @JoinColumn(name = "content_id"),
            inverseJoinColumns = @JoinColumn(name = "file_id")
    )
    private Set<File> files;
    @Column(length = 50, nullable = true)
    private String type;
    @ManyToOne
    @JoinColumn(name = "subject_id")
    private Subject subject;
    @ManyToOne
    @JoinColumn(name = "topic_id")
    private Topic topic;
    @ManyToOne
    @JoinColumn(name = "module_id")
    private Module module;
}
