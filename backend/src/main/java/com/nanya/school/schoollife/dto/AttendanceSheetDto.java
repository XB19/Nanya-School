package com.nanya.school.schoollife.dto;

import com.nanya.school.schoollife.AttendanceStatus;

import java.time.LocalDate;
import java.util.List;

/** Feuille d'appel d'un créneau à une date. status = null : appel pas encore fait pour cet élève. */
public record AttendanceSheetDto(ScheduleSlotDto slot, LocalDate date, boolean taken,
                                 AttendanceStatus teacherStatus, List<Entry> entries) {
    public record Entry(Long studentId, String firstName, String lastName, AttendanceStatus status, String comment) {
    }
}
