package com.nanya.school.progress.dto;

import jakarta.validation.constraints.PositiveOrZero;

public record LessonProgressRequest(@PositiveOrZero Long timeSpentSeconds) {
}
