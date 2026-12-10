package com.nanya.school.schoollife.dto;

import com.nanya.school.schoollife.AttendanceRecord;
import com.nanya.school.schoollife.AttendanceStatus;

import java.time.LocalDate;
import java.time.LocalTime;

public record AttendanceEntryDto(Long id, LocalDate date, LocalTime startTime, LocalTime endTime, String subjectName,
                                 String schoolClassName, Long personId, String personName, AttendanceStatus status,
                                 String comment) {
    public static AttendanceEntryDto from(AttendanceRecord r) {
        var s = r.getSlot();
        return new AttendanceEntryDto(r.getId(), r.getDate(), s.getStartTime(), s.getEndTime(),
                s.getSubject().getName(), s.getSchoolClass().getName(), r.getPerson().getId(),
                r.getPerson().getFullName(), r.getStatus(), r.getComment());
    }
}
