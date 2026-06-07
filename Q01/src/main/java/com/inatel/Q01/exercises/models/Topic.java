package com.inatel.Q01.exercises.models;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name="topics")
public class Topic {
    @Id
    @GeneratedValue(generator = "UUID")
    private UUID id;
    @Column(nullable = false, length = 150)
    private String name;
}
