package com.nanya.school.notification.dto;

import com.nanya.school.notification.NotificationType;
import com.nanya.school.user.Role;
import jakarta.validation.constraints.NotBlank;

/** Envoi groupé : filtrer par rôle et/ou niveau (élèves) ; sans filtre = tout le monde. */
public record BroadcastRequest(Role role, Long levelId, NotificationType type, @NotBlank String title,
                               String message, String link) {
}
