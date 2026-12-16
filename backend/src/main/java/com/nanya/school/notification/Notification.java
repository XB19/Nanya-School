package com.nanya.school.notification;

import com.nanya.school.common.TenantEntity;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "notifications", indexes = @Index(columnList = "recipient_id, readFlag"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification extends TenantEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "recipient_id")
    private User recipient;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NotificationType type;

    @Column(nullable = false)
    private String title;

    @Column(length = 2000)
    private String message;

    /** Lien côté front-end (ex : /courses/12). */
    private String link;

    @Column(name = "readFlag")
    @Builder.Default
    private boolean read = false;

    private Instant readAt;
}
