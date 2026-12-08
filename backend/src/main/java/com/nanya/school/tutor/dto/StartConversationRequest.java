package com.nanya.school.tutor.dto;

import jakarta.validation.constraints.NotBlank;

/** Démarre une conversation, éventuellement liée à une matière, une leçon ou un exercice. */
public record StartConversationRequest(String title, Long subjectId, Long lessonId, Long exerciseId,
                                       @NotBlank String message) {
}
