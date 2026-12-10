package com.nanya.school.admission;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AdmissionApplicationRepository extends JpaRepository<AdmissionApplication, Long> {
    List<AdmissionApplication> findByAcademicYearOrderByCreatedAtDesc(String academicYear);

    Optional<AdmissionApplication> findByReferenceIgnoreCase(String reference);

    long countByAcademicYear(String academicYear);
}
