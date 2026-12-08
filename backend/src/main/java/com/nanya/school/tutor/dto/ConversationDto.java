package com.nanya.school.tutor.dto;

import com.nanya.school.tutor.TutorConversation;

import java.time.Instant;
import java.util.List;

public record ConversationDto(Long id, String title, Long subjectId, String subjectName, Long lessonId,
                              Long exerciseId, Instant createdAt, Instant updatedAt, boolean aiAvailable,
                              List<TutorMessageDto> messages) {
    public static ConversationDto from(TutorConversation c, boolean withMessages, boolean aiAvailable) {
        return new ConversationDto(c.getId(), c.getTitle(),
                c.getSubject() != null ? c.getSubject().getId() : null,
                c.getSubject() != null ? c.getSubject().getName() : null,
                c.getLesson() != null ? c.getLesson().getId() : null,
                c.getExercise() != null ? c.getExercise().getId() : null,
                c.getCreatedAt(), c.getUpdatedAt(), aiAvailable,
                withMessages ? c.getMessages().stream().map(TutorMessageDto::from).toList() : null);
    }
}
