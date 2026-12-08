package com.nanya.school.catalog.dto;

import com.nanya.school.catalog.Lesson;

public record LessonSummary(Long id, String title, String summary, Integer durationMinutes, int position) {
    public static LessonSummary from(Lesson l) {
        return new LessonSummary(l.getId(), l.getTitle(), l.getSummary(), l.getDurationMinutes(), l.getPosition());
    }
}
