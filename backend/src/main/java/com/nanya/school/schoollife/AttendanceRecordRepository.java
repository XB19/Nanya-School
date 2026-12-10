package com.nanya.school.schoollife;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, Long> {
    List<AttendanceRecord> findBySlotIdAndDate(Long slotId, LocalDate date);

    List<AttendanceRecord> findByDateAndSlotIdIn(LocalDate date, Collection<Long> slotIds);

    List<AttendanceRecord> findByPersonIdOrderByDateDesc(Long personId);

    List<AttendanceRecord> findByDateBetweenAndStatusNot(LocalDate from, LocalDate to, AttendanceStatus status);

    void deleteBySlotId(Long slotId);
}
