package com.nanya.school.grading.dto;

import com.nanya.school.common.Term;
import jakarta.validation.constraints.NotNull;

/** Génère les bulletins de tous les élèves d'un niveau (ou d'un seul élève si studentId est fourni). */
public record GenerateReportCardsRequest(Long levelId, Long studentId, @NotNull Term term, String academicYear) {
}
