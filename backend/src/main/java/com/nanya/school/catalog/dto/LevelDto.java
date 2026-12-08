package com.nanya.school.catalog.dto;

import com.nanya.school.catalog.Cycle;
import com.nanya.school.catalog.Level;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record LevelDto(Long id, @NotBlank String code, @NotBlank String name, @NotNull Cycle cycle, int position) {
    public static LevelDto from(Level l) {
        return new LevelDto(l.getId(), l.getCode(), l.getName(), l.getCycle(), l.getPosition());
    }
}
