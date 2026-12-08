package com.nanya.school.tutor.dto;

import com.nanya.school.tutor.TutorMessage;
import com.nanya.school.tutor.ai.AiTutorClient;

import java.time.Instant;

public record TutorMessageDto(Long id, AiTutorClient.ChatMessage.Role role, String content, Instant createdAt) {
    public static TutorMessageDto from(TutorMessage m) {
        return new TutorMessageDto(m.getId(), m.getRole(), m.getContent(), m.getCreatedAt());
    }
}
