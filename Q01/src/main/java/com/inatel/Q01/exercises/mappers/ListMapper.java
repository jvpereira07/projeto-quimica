package com.inatel.Q01.exercises.mappers;

import com.inatel.Q01.exercises.dtos.ListCreateDTO;
import com.inatel.Q01.exercises.dtos.ListGetDTO;
import com.inatel.Q01.exercises.dtos.ListUpdateDTO;
import com.inatel.Q01.exercises.models.List;
import com.inatel.Q01.exercises.models.Difficult;
import com.inatel.Q01.exercises.models.Discipline;
import com.inatel.Q01.exercises.models.Subject;
import com.inatel.Q01.module.models.Module;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public final class ListMapper {

    private ListMapper() {}

    public static ListGetDTO toGetDTO(List list) {
        if (list == null) return null;
        return new ListGetDTO(
                list.getId(),
                list.getTitle(),
                list.getDescription(),
                list.getModule() != null ? list.getModule().getId() : null,
                list.getDiscipline() != null ? list.getDiscipline().getId() : null,
                list.getSubject() != null ? list.getSubject().getId() : null,
                list.getDifficulty() != null ? list.getDifficulty().name() : null,
                list.getDeadline()
        );
    }

    public static java.util.List<ListGetDTO> toGetDTOList(java.util.List<List> lists) {
        return lists == null ? java.util.List.of() : lists.stream().map(ListMapper::toGetDTO).toList();
    }

    public static List toEntity(ListCreateDTO dto) {
        if (dto == null) return null;
        List list = new List();
        list.setTitle(dto.getTitle());
        list.setDescription(dto.getDescription());
        list.setModule(toModule(dto.getModuleId()));
        list.setSubject(toSubject(dto.getSubjectId()));
        if (dto.getDifficulty() != null) {
            try {
                list.setDifficulty(Difficult.valueOf(dto.getDifficulty().toUpperCase()));
            } catch (Exception ignored) {}
        }
        list.setDeadline(dto.getDeadline());
        return list;
    }

    public static void updateEntity(List list, ListUpdateDTO dto) {
        if (list == null || dto == null) return;
        if (dto.getTitle() != null) list.setTitle(dto.getTitle());
        if (dto.getDescription() != null) list.setDescription(dto.getDescription());
        if (dto.getModuleId() != null) list.setModule(toModule(dto.getModuleId()));
        if (dto.getSubjectId() != null) list.setSubject(toSubject(dto.getSubjectId()));
        if (dto.getDifficulty() != null) {
            try {
                list.setDifficulty(Difficult.valueOf(dto.getDifficulty().toUpperCase()));
            } catch (Exception ignored) {}
        }
        if (dto.getDeadline() != null) list.setDeadline(dto.getDeadline());
    }

    private static Module toModule(UUID id) {
        if (id == null) return null;
        Module m = new Module();
        m.setId(id);
        return m;
    }

    private static Discipline toDiscipline(UUID id) {
        if (id == null) return null;
        Discipline d = new Discipline();
        d.setId(id);
        return d;
    }

    private static Subject toSubject(UUID id) {
        if (id == null) return null;
        Subject s = new Subject();
        s.setId(id);
        return s;
    }
}
