package com.nanya.school.catalog.dto;

import jakarta.validation.constraints.NotBlank;

public record LessonRequest(@NotBlank String title, String summary, String content, String videoUrl,
                            Integer durationMinutes, Integer position) {
}
