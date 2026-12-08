package com.nanya.school.evaluation;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    List<Submission> findByStudentIdOrderBySubmittedAtDesc(Long studentId);

    List<Submission> findByAssessmentIdOrderBySubmittedAtDesc(Long assessmentId);

    List<Submission> findByAssessmentIdAndStudentId(Long assessmentId, Long studentId);

    long countByAssessmentIdAndStudentId(Long assessmentId, Long studentId);

    List<Submission> findByStatusAndAssessmentCourseTeacherId(SubmissionStatus status, Long teacherId);
}
