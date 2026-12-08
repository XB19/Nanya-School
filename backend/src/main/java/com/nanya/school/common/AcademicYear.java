package com.nanya.school.common;

import java.time.LocalDate;

/** Année scolaire au format "2026-2027" (rentrée en septembre). */
public final class AcademicYear {

    private AcademicYear() {
    }

    public static String current() {
        LocalDate now = LocalDate.now();
        int start = now.getMonthValue() >= 9 ? now.getYear() : now.getYear() - 1;
        return start + "-" + (start + 1);
    }

    public static String orCurrent(String year) {
        return year == null || year.isBlank() ? current() : year;
    }
}
