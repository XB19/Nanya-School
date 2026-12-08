package com.nanya.school.evaluation.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

public record SubmitRequest(@NotNull List<AnswerRequest> answers) {

    public record AnswerRequest(@NotNull Long questionId, List<Long> choiceIds, String text) {
    }
}
