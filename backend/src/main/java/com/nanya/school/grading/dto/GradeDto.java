package com.nanya.school.grading.dto;

import com.nanya.school.common.Term;
import com.nanya.school.grading.Grade;

import java.time.LocalDate;

public record GradeDto(Long id, Long studentId, String studentName, Long subjectId, String subjectName,
                       String label, double value, double coefficient, Term term, String academicYear,
                       LocalDate date, String comment, String teacherName, Long submissionId) {
    public static GradeDto from(Grade g) {
        return new GradeDto(g.getId(), g.getStudent().getId(), g.getStudent().getFullName(), g.getSubject().getId(),
                g.getSubject().getName(), g.getLabel(), g.getValue(), g.getCoefficient(), g.getTerm(),
                g.getAcademicYear(), g.getDate(), g.getComment(),
                g.getTeacher() != null ? g.getTeacher().getFullName() : null,
                g.getSubmission() != null ? g.getSubmission().getId() : null);
    }
}
