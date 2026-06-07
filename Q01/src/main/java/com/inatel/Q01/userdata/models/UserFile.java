package com.inatel.Q01.userdata.models;

import com.inatel.Q01.module.models.File;
import com.inatel.Q01.user.model.User;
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
@Table(name="user_files")
public class UserFile {
    @Id
    @GeneratedValue(generator = "UUID")
    private UUID id;
    @ManyToOne
    @JoinColumn(name = "user_user_id")
    private User user;
    @ManyToOne
    @JoinColumn(name = "user_annotation_id")
    private UserAnnotation annotation;
    @OneToOne
    private File file;
}

