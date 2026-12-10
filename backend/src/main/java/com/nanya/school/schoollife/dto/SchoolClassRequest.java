package com.nanya.school.schoollife.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record SchoolClassRequest(@NotBlank String name, @NotNull Long levelId, String academicYear, String room,
                                 Long mainTeacherId, @Positive Integer capacity) {
}
