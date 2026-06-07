package com.inatel.Q01.exercises.services;

import com.inatel.Q01.exercises.dtos.ListCreateDTO;
import com.inatel.Q01.exercises.dtos.ListGetDTO;
import com.inatel.Q01.exercises.dtos.ListUpdateDTO;
import com.inatel.Q01.exercises.mappers.ListMapper;
import com.inatel.Q01.exercises.models.List;
import com.inatel.Q01.exercises.models.Discipline;
import com.inatel.Q01.exercises.repositories.ListRepository;
import com.inatel.Q01.exercises.repositories.DisciplineRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class ListService {
    private final ListRepository listRepository;
    private final DisciplineRepository disciplineRepository;

    public ListService(ListRepository listRepository, DisciplineRepository disciplineRepository) {
        this.listRepository = listRepository;
        this.disciplineRepository = disciplineRepository;
    }

    @Transactional(readOnly = true)
    public java.util.List<ListGetDTO> getAll() {
        java.util.List<List> lists = listRepository.findAll();
        return ListMapper.toGetDTOList(lists);
    }

    @Transactional(readOnly = true)
    public List getEntityById(UUID id) {
        return listRepository.findById(id).orElseThrow(() -> new RuntimeException("List not found"));
    }

    @Transactional(readOnly = true)
    public ListGetDTO getById(UUID id) {
        List list = getEntityById(id);
        return ListMapper.toGetDTO(list);
    }

    @Transactional
    public ListGetDTO create(ListCreateDTO dto) {
        List list = ListMapper.toEntity(dto);
        if (dto.getDisciplineId() != null) {
            list.setDiscipline(resolveDiscipline(dto.getDisciplineId()));
        }
        return ListMapper.toGetDTO(listRepository.save(list));
    }

    @Transactional
    public ListGetDTO update(List list, ListUpdateDTO dto) {
        ListMapper.updateEntity(list, dto);
        if (dto.getDisciplineId() != null) {
            list.setDiscipline(resolveDiscipline(dto.getDisciplineId()));
        }
        return ListMapper.toGetDTO(listRepository.save(list));
    }

    @Transactional
    public void deleteById(UUID id) {
        if (!listRepository.existsById(id)) {
            throw new RuntimeException("List not found");
        }
        listRepository.deleteById(id);
    }

    private Discipline resolveDiscipline(String disciplineIdOrName) {
        if (disciplineIdOrName == null || disciplineIdOrName.isBlank()) {
            return null;
        }
        try {
            UUID id = UUID.fromString(disciplineIdOrName.trim());
            return disciplineRepository.findById(id).orElseGet(() -> getOrCreateDisciplineByName(disciplineIdOrName));
        } catch (IllegalArgumentException e) {
            return getOrCreateDisciplineByName(disciplineIdOrName);
        }
    }

    private Discipline getOrCreateDisciplineByName(String name) {
        String trimmed = name.trim();
        return disciplineRepository.findByNameIgnoreCase(trimmed)
                .orElseGet(() -> {
                    Discipline d = new Discipline();
                    d.setName(trimmed);
                    return disciplineRepository.save(d);
                });
    }
}
