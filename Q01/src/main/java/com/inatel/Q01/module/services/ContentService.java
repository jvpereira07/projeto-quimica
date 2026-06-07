package com.inatel.Q01.module.services;

import com.inatel.Q01.exercises.models.Subject;
import com.inatel.Q01.exercises.models.Topic;
import com.inatel.Q01.exercises.repositories.SubjectRepository;
import com.inatel.Q01.exercises.repositories.TopicRepository;
import com.inatel.Q01.module.dtos.ContentCreateDTO;
import com.inatel.Q01.module.dtos.ContentGetDTO;
import com.inatel.Q01.module.dtos.ContentUpdateDTO;
import com.inatel.Q01.module.mappers.ContentMapper;
import com.inatel.Q01.module.models.Content;
import com.inatel.Q01.module.models.File;
import com.inatel.Q01.module.repositories.ContentRepository;
import com.inatel.Q01.module.repositories.FileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;

@Service
public class ContentService {
    private final ContentRepository contentRepository;
    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;
    private final FileRepository fileRepository;

    public ContentService(ContentRepository contentRepository, SubjectRepository subjectRepository, TopicRepository topicRepository, FileRepository fileRepository) {
        this.contentRepository = contentRepository;
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
        this.fileRepository = fileRepository;
    }

    @Transactional(readOnly = true)
    public List<ContentGetDTO> getAll() {
        List<Content> contents = contentRepository.findAll();
        return ContentMapper.toGetDTOList(contents);
    }

    @Transactional
    public ContentGetDTO create(ContentCreateDTO dto) {
        Content content = ContentMapper.toEntity(dto);
        if (dto.getSubjectId() != null) {
            content.setSubject(resolveSubject(dto.getSubjectId()));
        }
        if (dto.getTopicId() != null) {
            content.setTopic(resolveTopic(dto.getTopicId()));
        }
        if (dto.getFileIds() != null && !dto.getFileIds().isEmpty()) {
            content.setFiles(new LinkedHashSet<>(fileRepository.findAllById(dto.getFileIds())));
        }
        return ContentMapper.toGetDTO(contentRepository.save(content));
    }

    @Transactional
    public ContentGetDTO update(Content content, ContentUpdateDTO dto) {
        ContentMapper.updateEntity(content, dto);
        if (dto.getSubjectId() != null) {
            content.setSubject(resolveSubject(dto.getSubjectId()));
        }
        if (dto.getTopicId() != null) {
            content.setTopic(resolveTopic(dto.getTopicId()));
        }
        if (dto.getFileIds() != null) {
            if (content.getFiles() == null) {
                content.setFiles(new LinkedHashSet<>());
            } else {
                content.getFiles().clear();
            }
            content.getFiles().addAll(fileRepository.findAllById(dto.getFileIds()));
        }
        return ContentMapper.toGetDTO(contentRepository.save(content));
    }

    private Subject resolveSubject(String subjectIdOrName) {
        if (subjectIdOrName == null || subjectIdOrName.isBlank()) {
            return null;
        }
        try {
            UUID id = UUID.fromString(subjectIdOrName.trim());
            return subjectRepository.findById(id).orElseGet(() -> getOrCreateSubjectByName(subjectIdOrName));
        } catch (IllegalArgumentException e) {
            return getOrCreateSubjectByName(subjectIdOrName);
        }
    }

    private Subject getOrCreateSubjectByName(String name) {
        String trimmed = name.trim();
        return subjectRepository.findByNameIgnoreCase(trimmed)
                .orElseGet(() -> {
                    Subject s = new Subject();
                    s.setName(trimmed);
                    return subjectRepository.save(s);
                });
    }

    private Topic resolveTopic(String topicIdOrName) {
        if (topicIdOrName == null || topicIdOrName.isBlank()) {
            return null;
        }
        try {
            UUID id = UUID.fromString(topicIdOrName.trim());
            return topicRepository.findById(id).orElseGet(() -> getOrCreateTopicByName(topicIdOrName));
        } catch (IllegalArgumentException e) {
            return getOrCreateTopicByName(topicIdOrName);
        }
    }

    private Topic getOrCreateTopicByName(String name) {
        String trimmed = name.trim();
        return topicRepository.findByNameIgnoreCase(trimmed)
                .orElseGet(() -> {
                    Topic t = new Topic();
                    t.setName(trimmed);
                    return topicRepository.save(t);
                });
    }

    @Transactional(readOnly = true)
    public Content getEntityById(UUID id) {
        return contentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Content not found"));
    }

    @Transactional(readOnly = true)
    public ContentGetDTO getById(UUID id) {
        Content content = getEntityById(id);
        return ContentMapper.toGetDTO(content);
    }

    @Transactional
    public void deleteById(UUID id) {
        if (!contentRepository.existsById(id)) {
            throw new RuntimeException("Content not found");
        }
        contentRepository.deleteById(id);
    }
}