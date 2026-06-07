package com.inatel.Q01.module.services;

import com.inatel.Q01.module.dtos.ModuleCreateDTO;
import com.inatel.Q01.module.dtos.ModuleGetDTO;
import com.inatel.Q01.module.dtos.ModuleUpdateDTO;
import com.inatel.Q01.module.mappers.ModuleMapper;
import com.inatel.Q01.module.models.Module;
import com.inatel.Q01.module.repositories.ModuleRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class ModuleService {
    private final ModuleRepository moduleRepository;
    private final ModuleMapper mapper;

    public ModuleService(ModuleRepository moduleRepository, ModuleMapper mapper) {
        this.moduleRepository = moduleRepository;
        this.mapper = mapper;
    }

    //CRUD CREATE, READ, UPDATE, DELETE

    public List<ModuleGetDTO> getAll(){
        List<Module> modules = moduleRepository.findAll();
        return mapper.toGetDTOList(modules);
    }

    public ModuleGetDTO create(ModuleCreateDTO dto) {
        Module module = ModuleMapper.toEntity(dto);
        return mapper.toGetDTO(moduleRepository.save(module));
    }

    public ModuleGetDTO update(Module module, ModuleUpdateDTO dto) {
        ModuleMapper.updateEntity(module, dto);
        return mapper.toGetDTO(moduleRepository.save(module));
    }

    public Module getEntityById(UUID id) {
        return moduleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Module not found"));
    }

    public ModuleGetDTO getById(UUID id) {
        Module module = getEntityById(id);
        return mapper.toGetDTO(module);
    }

    public void deleteById(UUID id) {
        if (!moduleRepository.existsById(id)) {
            throw new RuntimeException("Module not found");
        }
        moduleRepository.deleteById(id);
    }

}
