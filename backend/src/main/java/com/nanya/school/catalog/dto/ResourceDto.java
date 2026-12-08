package com.nanya.school.catalog.dto;

import com.nanya.school.catalog.Resource;
import com.nanya.school.catalog.ResourceType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ResourceDto(Long id, @NotBlank String title, String description, @NotNull ResourceType type,
                          @NotBlank String url) {
    public static ResourceDto from(Resource r) {
        return new ResourceDto(r.getId(), r.getTitle(), r.getDescription(), r.getType(), r.getUrl());
    }
}
