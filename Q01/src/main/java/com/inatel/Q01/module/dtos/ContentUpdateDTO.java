package com.inatel.Q01.module.dtos;

import java.util.Set;
import java.util.UUID;

public class ContentUpdateDTO {
    private String name;
    private String text;
    private String description;
    private Set<UUID> fileIds;
    private String type;
    private String subjectId;
    private String topicId;
    private UUID moduleId;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Set<UUID> getFileIds() {
        return fileIds;
    }

    public void setFileIds(Set<UUID> fileIds) {
        this.fileIds = fileIds;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getSubjectId() {
        return subjectId;
    }

    public void setSubjectId(String subjectId) {
        this.subjectId = subjectId;
    }

    public String getTopicId() {
        return topicId;
    }

    public void setTopicId(String topicId) {
        this.topicId = topicId;
    }

    public UUID getModuleId() {
        return moduleId;
    }

    public void setModuleId(UUID moduleId) {
        this.moduleId = moduleId;
    }
}