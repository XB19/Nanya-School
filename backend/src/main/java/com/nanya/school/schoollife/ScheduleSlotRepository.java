package com.nanya.school.schoollife;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.DayOfWeek;
import java.util.List;

public interface ScheduleSlotRepository extends JpaRepository<ScheduleSlot, Long> {
    List<ScheduleSlot> findBySchoolClassId(Long schoolClassId);

    List<ScheduleSlot> findByTeacherId(Long teacherId);

    List<ScheduleSlot> findByDayOfWeekAndSchoolClass_AcademicYear(DayOfWeek day, String academicYear);

    long countBySchoolClassId(Long schoolClassId);
}
