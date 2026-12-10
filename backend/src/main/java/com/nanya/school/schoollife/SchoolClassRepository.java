package com.nanya.school.schoollife;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SchoolClassRepository extends JpaRepository<SchoolClass, Long> {
    List<SchoolClass> findByAcademicYearOrderByLevel_PositionAscNameAsc(String academicYear);

    boolean existsByNameIgnoreCaseAndAcademicYear(String name, String academicYear);
}
