package com.nanya.school.evaluation.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

/** Correction manuelle des questions ouvertes (et éventuels ajustements). */
public record GradeSubmissionRequest(List<AnswerGrade> answers, String feedback) {

    public record AnswerGrade(@NotNull Long answerId, @NotNull Double points, String comment) {
    }
}
