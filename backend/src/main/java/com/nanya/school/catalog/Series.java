package com.nanya.school.catalog;

import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.user.User;

import java.util.List;

/** Séries du lycée. Un cours ou un élève sans série n'est jamais filtré. */
public final class Series {

    private Series() {
    }

    public static List<String> of(Level level) {
        if (level == null) return List.of();
        return switch (level.getCode()) {
            case "2ND" -> List.of("A4", "CD");
            case "1ER", "TLE" -> List.of("A4", "C", "D");
            default -> List.of();
        };
    }

    /** Série vérifiée pour ce niveau, ou null si elle n'est pas renseignée. */
    public static String check(String series, Level level) {
        if (series == null || series.isBlank()) return null;
        String s = series.trim().toUpperCase();
        if (!of(level).contains(s)) {
            throw new BadRequestException("La série " + s + " n'existe pas pour ce niveau");
        }
        return s;
    }

    /** Vrai si le cours concerne cet élève. La série ne compte que dans son propre niveau. */
    public static boolean concerns(Course course, User student) {
        if (course.getSeries() == null || student.getSeries() == null || student.getLevel() == null) return true;
        if (!student.getLevel().getId().equals(course.getLevel().getId())) return true;
        return course.getSeries().equals(student.getSeries());
    }

    /** Vrai si le cours est au programme de cet élève : son niveau, et sa série ou un cours commun. */
    public static boolean inProgramOf(Course course, User student) {
        return student.getLevel() != null
                && student.getLevel().getId().equals(course.getLevel().getId())
                && concerns(course, student);
    }
}
