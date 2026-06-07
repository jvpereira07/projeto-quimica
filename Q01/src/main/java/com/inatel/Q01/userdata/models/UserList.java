package com.inatel.Q01.userdata.models;

import com.inatel.Q01.exercises.models.Exercise;
import com.inatel.Q01.user.model.User;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name="user_lists")

public class UserList {
    @Id
    @GeneratedValue(generator = "UUID")
    private UUID id;
    @ManyToOne
    @JoinColumn(name="user_id")
    private User user;
        @ManyToMany(fetch = jakarta.persistence.FetchType.LAZY)
        @JoinTable(
            name = "user_list_exercises",
            joinColumns = @JoinColumn(name = "user_list_id"),
            inverseJoinColumns = @JoinColumn(name = "exercise_id")
        )
        private Set<Exercise> exercises;
    private BigDecimal percentage;
    private Instant answeredAt;

}
