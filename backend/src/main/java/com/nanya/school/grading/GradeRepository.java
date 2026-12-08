package com.nanya.school.grading;

import com.nanya.school.common.Term;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GradeRepository extends JpaRepository<Grade, Long> {
    List<Grade> findByStudentIdAndAcademicYearOrderByDateDesc(Long studentId, String academicYear);

    List<Grade> findByStudentIdAndAcademicYearAndTerm(Long studentId, String academicYear, Term term);

    Optional<Grade> findBySubmissionId(Long submissionId);
}
