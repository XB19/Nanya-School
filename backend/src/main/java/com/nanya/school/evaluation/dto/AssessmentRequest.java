package com.nanya.school.evaluation.dto;

import com.nanya.school.common.Term;
import com.nanya.school.evaluation.AssessmentType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;

public record AssessmentRequest(
        @NotNull Long courseId,
        @NotBlank String title,
        String instructions,
        @NotNull AssessmentType type,
        Integer durationMinutes,
        Integer maxAttempts,
        Instant availableFrom,
        Instant dueAt,
        Boolean countsInGrades,
        Double coefficient,
        Term term,
        String academicYear,
        Boolean published,
        @Valid List<QuestionRequest> questions) {
}
