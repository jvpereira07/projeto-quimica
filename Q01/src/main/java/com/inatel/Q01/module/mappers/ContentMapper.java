package com.inatel.Q01.module.mappers;

import com.inatel.Q01.exercises.models.Subject;
import com.inatel.Q01.exercises.models.Topic;
import com.inatel.Q01.module.dtos.ContentCreateDTO;
import com.inatel.Q01.module.dtos.ContentGetDTO;
import com.inatel.Q01.module.dtos.ContentUpdateDTO;
import com.inatel.Q01.module.models.Content;
import com.inatel.Q01.module.models.File;
import com.inatel.Q01.module.models.Module;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Component
public final class ContentMapper {

    private ContentMapper() {
    }

    public static ContentGetDTO toGetDTO(Content content) {
        if (content == null) {
            return null;
        }

        return new ContentGetDTO(
                content.getId(),
                content.getName(),
                content.getText(),
                content.getDescription(),
                toFileIds(content.getFiles()),
                content.getType(),
                toSubjectId(content.getSubject()),
                toTopicId(content.getTopic()),
                toModuleId(content.getModule())
        );
    }

    public static List<ContentGetDTO> toGetDTOList(List<Content> contents) {
        return contents == null ? List.of() : contents.stream().map(ContentMapper::toGetDTO).toList();
    }

    public static Content toEntity(ContentCreateDTO dto) {
        if (dto == null) {
            return null;
        }

        Content content = new Content();
        content.setName(dto.getName());
        content.setText(dto.getText());
        content.setDescription(dto.getDescription());
        content.setType(dto.getType());
        content.setModule(toModule(dto.getModuleId()));
        return content;
    }

    public static void updateEntity(Content content, ContentUpdateDTO dto) {
        if (content == null || dto == null) {
            return;
        }

        if (dto.getName() != null) {
            content.setName(dto.getName());
        }
        if (dto.getText() != null) {
            content.setText(dto.getText());
        }
        if (dto.getDescription() != null) {
            content.setDescription(dto.getDescription());
        }
        if (dto.getType() != null) {
            content.setType(dto.getType());
        }
        if (dto.getModuleId() != null) {
            content.setModule(toModule(dto.getModuleId()));
        }
    }

    private static Set<UUID> toFileIds(Set<File> files) {
        if (files == null || files.isEmpty()) {
            return Set.of();
        }
        return files.stream()
                .filter(file -> file != null && file.getId() != null)
                .map(File::getId)
                .collect(LinkedHashSet::new, Set::add, Set::addAll);
    }

    private static Set<File> toFiles(Set<UUID> fileIds) {
        if (fileIds == null || fileIds.isEmpty()) {
            return Set.of();
        }
        return fileIds.stream()
                .filter(uuid -> uuid != null)
                .map(ContentMapper::toFile)
                .collect(LinkedHashSet::new, Set::add, Set::addAll);
    }

    private static Subject toSubject(UUID subjectId) {
        if (subjectId == null) {
            return null;
        }
        Subject subject = new Subject();
        subject.setId(subjectId);
        return subject;
    }

    private static Topic toTopic(UUID topicId) {
        if (topicId == null) {
            return null;
        }
        Topic topic = new Topic();
        topic.setId(topicId);
        return topic;
    }

    private static Module toModule(UUID moduleId) {
        if (moduleId == null) {
            return null;
        }
        Module module = new Module();
        module.setId(moduleId);
        return module;
    }

    private static File toFile(UUID fileId) {
        File file = new File();
        file.setId(fileId);
        return file;
    }

    private static UUID toSubjectId(Subject subject) {
        return subject == null ? null : subject.getId();
    }

    private static UUID toTopicId(Topic topic) {
        return topic == null ? null : topic.getId();
    }

    private static UUID toModuleId(Module module) {
        return module == null ? null : module.getId();
    }
}