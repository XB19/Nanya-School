package com.nanya.school.evaluation.dto;

import com.nanya.school.common.Term;
import com.nanya.school.evaluation.Assessment;
import com.nanya.school.evaluation.AssessmentType;

import java.time.Instant;

public record AssessmentSummary(Long id, String title, AssessmentType type, Long courseId, String courseTitle,
                                String subjectName, String levelName, int questionCount, double maxScore,
                                Integer durationMinutes, Integer maxAttempts, Instant availableFrom, Instant dueAt,
                                boolean countsInGrades, double coefficient, Term term, String academicYear,
                                boolean published) {
    public static AssessmentSummary from(Assessment a) {
        return new AssessmentSummary(a.getId(), a.getTitle(), a.getType(), a.getCourse().getId(),
                a.getCourse().getTitle(), a.getCourse().getSubject().getName(), a.getCourse().getLevel().getName(),
                a.getQuestions().size(), a.getMaxScore(), a.getDurationMinutes(), a.getMaxAttempts(),
                a.getAvailableFrom(), a.getDueAt(), a.isCountsInGrades(), a.getCoefficient(), a.getTerm(),
                a.getAcademicYear(), a.isPublished());
    }
}
