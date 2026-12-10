package com.nanya.school.schoollife.dto;

import java.util.List;

/** Bilan d'assiduité d'un élève : compteurs et liste des absences / retards. */
public record StudentAttendanceDto(Long studentId, String studentName, long sessions, long absences,
                                   long excused, long lates, double attendanceRate,
                                   List<AttendanceEntryDto> incidents) {
}
