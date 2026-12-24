package com.nanya.school.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CourseRequest(@NotBlank String title, String description, String coverImageUrl,
                            @NotNull Long subjectId, @NotNull Long levelId, Boolean published, String series) {
}
