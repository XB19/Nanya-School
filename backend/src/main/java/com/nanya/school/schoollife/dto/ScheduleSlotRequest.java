package com.nanya.school.schoollife.dto;

import jakarta.validation.constraints.NotNull;

import java.time.DayOfWeek;
import java.time.LocalTime;

public record ScheduleSlotRequest(@NotNull Long schoolClassId, @NotNull Long subjectId, Long teacherId,
                                  @NotNull DayOfWeek dayOfWeek, @NotNull LocalTime startTime,
                                  @NotNull LocalTime endTime, String room) {
}
