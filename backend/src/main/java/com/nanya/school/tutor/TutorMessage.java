package com.nanya.school.tutor;

import com.nanya.school.common.TenantEntity;
import com.nanya.school.tutor.ai.AiTutorClient;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "tutor_messages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TutorMessage extends TenantEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "conversation_id")
    private TutorConversation conversation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AiTutorClient.ChatMessage.Role role;

    @Lob
    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;
}
