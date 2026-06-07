package com.inatel.Q01.module.mappers;

import com.inatel.Q01.module.dtos.ModuleCreateDTO;
import com.inatel.Q01.module.dtos.ModuleGetDTO;
import com.inatel.Q01.module.dtos.ModuleUpdateDTO;
import com.inatel.Q01.module.models.File;
import com.inatel.Q01.module.models.Module;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Objects;
import java.util.UUID;
@Component
public final class ModuleMapper {

    private ModuleMapper() {
    }

    public static ModuleGetDTO toGetDTO(Module module) {
        if (module == null) {
            return null;
        }

        String imageId = null;
        if (module.getImage() != null && module.getImage().getId() != null) {
            imageId = module.getImage().getId().toString();
        }

        return new ModuleGetDTO(
            module.getId(),
                module.getName(),
                module.getType(),
                imageId,
                module.getDescription()
        );
    }

    public static List<ModuleGetDTO> toGetDTOList(List<Module> modules) {
        return modules == null ? List.of() : modules.stream().map(ModuleMapper::toGetDTO).toList();
    }

    public static Module toEntity(ModuleCreateDTO dto) {
        if (dto == null) {
            return null;
        }

        Module module = new Module();
        module.setName(dto.getName());
        module.setType(dto.getType());
        module.setDescription(dto.getDescription());
        module.setImage(toFile(dto.getImageId()));
        return module;
    }

    public static void updateEntity(Module module, ModuleUpdateDTO dto) {
        if (module == null || dto == null) {
            return;
        }

        if (dto.getName() != null) {
            module.setName(dto.getName());
        }
        if (dto.getType() != null) {
            module.setType(dto.getType());
        }
        if (dto.getDescription() != null) {
            module.setDescription(dto.getDescription());
        }
        if (dto.getImageId() != null) {
            module.setImage(toFile(dto.getImageId()));
        }
    }

    private static File toFile(UUID imageId) {
        if (imageId == null) {
            return null;
        }
        File file = new File();
        file.setId(imageId);
        return file;
    }
}
