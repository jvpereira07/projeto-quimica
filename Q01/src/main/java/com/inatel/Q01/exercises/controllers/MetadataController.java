package com.inatel.Q01.exercises.controllers;

import com.inatel.Q01.exercises.models.*;
import com.inatel.Q01.exercises.repositories.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class MetadataController {

    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;
    private final DisciplineRepository disciplineRepository;
    private final CompetenceRepository competenceRepository;
    private final ListRepository listRepository;

    public MetadataController(SubjectRepository subjectRepository,
                              TopicRepository topicRepository,
                              DisciplineRepository disciplineRepository,
                              CompetenceRepository competenceRepository,
                              ListRepository listRepository) {
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
        this.disciplineRepository = disciplineRepository;
        this.competenceRepository = competenceRepository;
        this.listRepository = listRepository;
    }

    @GetMapping("/subjects")
    public ResponseEntity<List<Subject>> getSubjects() {
        return ResponseEntity.ok(subjectRepository.findAll());
    }

    @GetMapping("/topics")
    public ResponseEntity<List<Topic>> getTopics() {
        return ResponseEntity.ok(topicRepository.findAll());
    }

    @GetMapping("/disciplines")
    public ResponseEntity<List<Discipline>> getDisciplines() {
        return ResponseEntity.ok(disciplineRepository.findAll());
    }

    @GetMapping("/competences")
    public ResponseEntity<List<Competence>> getCompetences() {
        return ResponseEntity.ok(competenceRepository.findAll());
    }

}
