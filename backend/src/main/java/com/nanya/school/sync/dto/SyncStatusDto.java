package com.nanya.school.sync.dto;

import java.time.Instant;
import java.util.List;

/**
 * État de la synchronisation vu par l'administration de l'école.
 * Serveur local : dernière synchronisation, modifications en attente d'envoi, erreur éventuelle.
 * Plateforme : serveurs locaux de l'école et leur dernier contact.
 */
public record SyncStatusDto(String mode, int nodeId, String schoolName, boolean initialized,
                            Instant lastAttemptAt, Instant lastSuccessAt, String lastError, long pendingChanges,
                            List<SyncNodeDto> nodes, List<ConflictDto> conflicts, long conflictCount) {

    public record ConflictDto(Long id, String direction, String message, Instant occurredAt) {
    }
}
