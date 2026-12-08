package com.nanya.school.notification.dto;

import com.nanya.school.notification.Notification;
import com.nanya.school.notification.NotificationType;

import java.time.Instant;

public record NotificationDto(Long id, NotificationType type, String title, String message, String link,
                              boolean read, Instant createdAt, Instant readAt) {
    public static NotificationDto from(Notification n) {
        return new NotificationDto(n.getId(), n.getType(), n.getTitle(), n.getMessage(), n.getLink(), n.isRead(),
                n.getCreatedAt(), n.getReadAt());
    }
}
