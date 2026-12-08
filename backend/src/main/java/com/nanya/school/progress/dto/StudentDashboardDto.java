package com.nanya.school.progress.dto;

import com.nanya.school.user.dto.UserResponse;

import java.util.List;

/** Tableau de bord de progression d'un élève (vu par lui, ses parents ou l'équipe pédagogique). */
public record StudentDashboardDto(UserResponse student, int enrolledCourses, int completedCourses,
                                  int lessonsCompleted, long totalTimeMinutes, int assessmentsTaken,
                                  Double assessmentsAverageOn20, Double currentTermAverage,
                                  List<CourseProgressDto> courses, List<SubjectPerformanceDto> subjects,
                                  List<String> alerts) {
}
