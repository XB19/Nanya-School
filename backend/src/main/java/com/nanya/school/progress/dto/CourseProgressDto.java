package com.nanya.school.progress.dto;

import java.time.Instant;
import java.util.List;

public record CourseProgressDto(Long courseId, String courseTitle, String subjectName, int totalLessons,
                                int completedLessons, double percent, Instant lastAccessAt, Instant completedAt,
                                List<Long> completedLessonIds) {
}
