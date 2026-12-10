package com.nanya.school.finance;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FeeScheduleRepository extends JpaRepository<FeeSchedule, Long> {
    List<FeeSchedule> findByAcademicYearOrderByLevel_PositionAsc(String academicYear);

    Optional<FeeSchedule> findByLevelIdAndAcademicYear(Long levelId, String academicYear);
}
