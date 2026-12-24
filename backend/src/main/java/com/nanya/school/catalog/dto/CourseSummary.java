package com.nanya.school.catalog.dto;

import com.nanya.school.catalog.Course;

public record CourseSummary(Long id, String title, String description, String coverImageUrl,
                            SubjectDto subject, LevelDto level, Long teacherId, String teacherName,
                            boolean published, int lessonCount, String series) {
    public static CourseSummary from(Course c) {
        return new CourseSummary(c.getId(), c.getTitle(), c.getDescription(), c.getCoverImageUrl(),
                SubjectDto.from(c.getSubject()), LevelDto.from(c.getLevel()),
                c.getTeacher() != null ? c.getTeacher().getId() : null,
                c.getTeacher() != null ? c.getTeacher().getFullName() : null,
                c.isPublished(), c.getLessons().size(), c.getSeries());
    }
}
