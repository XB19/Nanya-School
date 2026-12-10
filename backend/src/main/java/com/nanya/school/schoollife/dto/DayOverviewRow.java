package com.nanya.school.schoollife.dto;

import com.nanya.school.schoollife.AttendanceStatus;

/** Suivi journalier : un créneau du jour, l'appel est-il fait, combien d'absents, l'enseignant est-il là. */
public record DayOverviewRow(ScheduleSlotDto slot, boolean rollTaken, long studentCount, long absentCount,
                             long lateCount, AttendanceStatus teacherStatus) {
}
