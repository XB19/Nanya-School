package com.nanya.school.evaluation.dto;

import com.nanya.school.evaluation.QuestionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record QuestionRequest(@NotBlank String text, @NotNull QuestionType type, Double points,
                              String expectedAnswer, String explanation, List<ChoiceRequest> choices) {

    public record ChoiceRequest(@NotBlank String text, boolean correct) {
    }
}
