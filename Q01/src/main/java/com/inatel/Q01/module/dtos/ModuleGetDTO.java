package com.inatel.Q01.module.dtos;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ModuleGetDTO {
    private UUID id;
    private String name;
    private String type;
    private String image;
    private String description;
}
