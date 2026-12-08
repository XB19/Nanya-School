package com.nanya.school.catalog.dto;

import com.nanya.school.catalog.Subject;
import jakarta.validation.constraints.NotBlank;

public record SubjectDto(Long id, @NotBlank String code, @NotBlank String name, String description, String icon,
                         String color, Double coefficient) {
    public static SubjectDto from(Subject s) {
        return new SubjectDto(s.getId(), s.getCode(), s.getName(), s.getDescription(), s.getIcon(), s.getColor(),
                s.getCoefficient());
    }
}
