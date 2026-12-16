package com.nanya.school.school.dto;

/** Ligne du tableau de bord de la plateforme : une école et ses effectifs. */
public record SchoolOverviewDto(SchoolDto school, long students, long teachers, long parents, long staff) {
}
