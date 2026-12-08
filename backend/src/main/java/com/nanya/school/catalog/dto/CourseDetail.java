package com.nanya.school.catalog.dto;

import com.nanya.school.catalog.Course;

import java.util.List;

public record CourseDetail(CourseSummary course, List<LessonSummary> lessons, List<ResourceDto> resources) {
    public static CourseDetail from(Course c) {
        return new CourseDetail(CourseSummary.from(c),
                c.getLessons().stream().map(LessonSummary::from).toList(),
                c.getResources().stream().map(ResourceDto::from).toList());
    }
}
