package com.nanya.school.finance.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

public record FeeScheduleRequest(@NotBlank String label, @NotNull Long levelId, String academicYear,
                                 @Positive long totalAmount, String decisionReference,
                                 @NotEmpty List<@Valid Installment> installments) {
    public record Installment(@NotBlank String label, @Positive long amount, @NotNull LocalDate dueDate) {
    }
}
