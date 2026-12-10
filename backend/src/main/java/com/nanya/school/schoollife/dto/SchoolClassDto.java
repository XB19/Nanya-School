package com.nanya.school.schoollife.dto;

import com.nanya.school.schoollife.SchoolClass;

public record SchoolClassDto(Long id, String name, Long levelId, String levelName, String academicYear, String room,
                             Long mainTeacherId, String mainTeacherName, Integer capacity, long studentCount,
                             long slotCount) {
    public static SchoolClassDto from(SchoolClass c, long studentCount, long slotCount) {
        return new SchoolClassDto(c.getId(), c.getName(), c.getLevel().getId(), c.getLevel().getName(),
                c.getAcademicYear(), c.getRoom(),
                c.getMainTeacher() != null ? c.getMainTeacher().getId() : null,
                c.getMainTeacher() != null ? c.getMainTeacher().getFullName() : null,
                c.getCapacity(), studentCount, slotCount);
    }
}
