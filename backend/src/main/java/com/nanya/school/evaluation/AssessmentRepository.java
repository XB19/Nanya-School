package com.nanya.school.evaluation;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AssessmentRepository extends JpaRepository<Assessment, Long> {
    List<Assessment> findByCourseIdOrderByCreatedAtDesc(Long courseId);

    List<Assessment> findByCourseLevelIdAndPublishedTrueOrderByCreatedAtDesc(Long levelId);
}
