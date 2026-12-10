package com.nanya.school.schoollife.dto;

import com.nanya.school.schoollife.AttendanceStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

public record AttendanceSheetRequest(@NotNull Long slotId, @NotNull LocalDate date,
                                     @NotEmpty List<@Valid Entry> entries) {
    public record Entry(@NotNull Long studentId, @NotNull AttendanceStatus status, String comment) {
    }
}
