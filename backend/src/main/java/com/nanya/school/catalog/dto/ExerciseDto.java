package com.nanya.school.catalog.dto;

import com.nanya.school.catalog.Difficulty;
import com.nanya.school.catalog.Exercise;
import jakarta.validation.constraints.NotBlank;

public record ExerciseDto(Long id, @NotBlank String title, @NotBlank String statement, String hint,
                          String solution, Difficulty difficulty) {
    public static ExerciseDto from(Exercise e, boolean withSolution) {
        return new ExerciseDto(e.getId(), e.getTitle(), e.getStatement(), e.getHint(),
                withSolution ? e.getSolution() : null, e.getDifficulty());
    }
}
