package com.nanya.school.grading.dto;

import com.nanya.school.common.Term;
import com.nanya.school.grading.ReportCard;
import com.nanya.school.grading.ReportCardEntry;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

public record ReportCardDto(Long id, Long studentId, String studentName, String levelName, Term term,
                            String academicYear, Double generalAverage, Integer rank, Integer classSize,
                            String generalAppreciation, boolean published, Instant publishedAt,
                            List<EntryDto> entries) {

    public static ReportCardDto from(ReportCard r) {
        return new ReportCardDto(r.getId(), r.getStudent().getId(), r.getStudent().getFullName(),
                r.getLevel() != null ? r.getLevel().getName() : null, r.getTerm(), r.getAcademicYear(),
                r.getGeneralAverage(), r.getRank(), r.getClassSize(), r.getGeneralAppreciation(), r.isPublished(),
                r.getPublishedAt(),
                r.getEntries().stream().sorted(Comparator.comparing(e -> e.getSubject().getName()))
                        .map(EntryDto::from).toList());
    }

    public record EntryDto(Long id, Long subjectId, String subjectName, double average, double coefficient,
                           int gradeCount, Double minAverageInLevel, Double maxAverageInLevel,
                           String appreciation) {
        static EntryDto from(ReportCardEntry e) {
            return new EntryDto(e.getId(), e.getSubject().getId(), e.getSubject().getName(), e.getAverage(),
                    e.getCoefficient(), e.getGradeCount(), e.getMinAverageInLevel(), e.getMaxAverageInLevel(),
                    e.getAppreciation());
        }
    }
}
