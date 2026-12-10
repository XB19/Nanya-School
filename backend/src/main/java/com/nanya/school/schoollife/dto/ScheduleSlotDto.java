package com.nanya.school.schoollife.dto;

import com.nanya.school.schoollife.ScheduleSlot;

import java.time.DayOfWeek;
import java.time.LocalTime;

public record ScheduleSlotDto(Long id, Long schoolClassId, String schoolClassName, Long subjectId, String subjectName,
                              Long teacherId, String teacherName, DayOfWeek dayOfWeek, LocalTime startTime,
                              LocalTime endTime, String room) {
    public static ScheduleSlotDto from(ScheduleSlot s) {
        String room = s.getRoom() != null ? s.getRoom() : s.getSchoolClass().getRoom();
        return new ScheduleSlotDto(s.getId(), s.getSchoolClass().getId(), s.getSchoolClass().getName(),
                s.getSubject().getId(), s.getSubject().getName(),
                s.getTeacher() != null ? s.getTeacher().getId() : null,
                s.getTeacher() != null ? s.getTeacher().getFullName() : null,
                s.getDayOfWeek(), s.getStartTime(), s.getEndTime(), room);
    }
}
