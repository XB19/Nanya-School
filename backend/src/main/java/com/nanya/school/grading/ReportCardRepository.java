package com.nanya.school.grading;

import com.nanya.school.common.Term;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReportCardRepository extends JpaRepository<ReportCard, Long> {
    Optional<ReportCard> findByStudentIdAndTermAndAcademicYear(Long studentId, Term term, String academicYear);

    List<ReportCard> findByStudentIdOrderByAcademicYearDescTermDesc(Long studentId);

    List<ReportCard> findByStudentIdAndPublishedTrueOrderByAcademicYearDescTermDesc(Long studentId);

    List<ReportCard> findByLevelIdAndTermAndAcademicYear(Long levelId, Term term, String academicYear);
}
