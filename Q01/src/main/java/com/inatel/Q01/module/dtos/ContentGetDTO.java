package com.inatel.Q01.module.dtos;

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
public class ContentGetDTO {
    private UUID id;
    private String name;
    private String text;
    private String description;
    private Set<UUID> fileIds;
    private String type;
    private UUID subjectId;
    private UUID topicId;
    private UUID moduleId;
}