package com.nanya.school.catalog.dto;

import com.nanya.school.catalog.Lesson;

import java.util.List;

public record LessonDetail(Long id, Long courseId, String courseTitle, String title, String summary, String content,
                           String videoUrl, Integer durationMinutes, int position, List<ExerciseDto> exercises) {
    /** @param withSolutions false pour un élève : solutions masquées. */
    public static LessonDetail from(Lesson l, boolean withSolutions) {
        return new LessonDetail(l.getId(), l.getCourse().getId(), l.getCourse().getTitle(), l.getTitle(),
                l.getSummary(), l.getContent(), l.getVideoUrl(), l.getDurationMinutes(), l.getPosition(),
                l.getExercises().stream().map(e -> ExerciseDto.from(e, withSolutions)).toList());
    }
}
