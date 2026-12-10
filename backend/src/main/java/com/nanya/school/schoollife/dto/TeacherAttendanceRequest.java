package com.nanya.school.schoollife.dto;

import com.nanya.school.schoollife.AttendanceStatus;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record TeacherAttendanceRequest(@NotNull Long slotId, @NotNull LocalDate date,
                                       @NotNull AttendanceStatus status, String comment) {
}
