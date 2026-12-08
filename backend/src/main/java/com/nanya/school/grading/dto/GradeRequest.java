package com.nanya.school.grading.dto;

import com.nanya.school.common.Term;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record GradeRequest(@NotNull Long studentId, @NotNull Long subjectId, @NotBlank String label,
                           @NotNull @DecimalMin("0") @DecimalMax("20") Double value,
                           @Positive Double coefficient, @NotNull Term term, String academicYear,
                           LocalDate date, String comment) {
}
