package com.nanya.school.sync;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * Journal des modifications de ce serveur : une ligne par création, modification ou suppression. Le numéro
 * {@code seq} ne fait que croître : chaque serveur retient jusqu'où il a lu le journal de l'autre.
 * Écrit par {@link SyncJournalListener} (jamais par le code métier).
 */
@Entity
@Table(name = "sync_journal", indexes = @Index(name = "idx_sync_journal_school_seq", columnList = "school_id, seq"))
@Getter
@NoArgsConstructor
public class SyncJournalEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long seq;

    /** École concernée ; null pour les données communes (niveaux, matières). */
    @Column(name = "school_id")
    private Long schoolId;

    @Column(name = "entity_type", nullable = false)
    private String entityType;

    @Column(name = "entity_id", nullable = false)
    private Long entityId;

    private boolean deleted;

    /** Serveur où la modification a été faite (0 = plateforme). */
    @Column(name = "origin_node", nullable = false)
    private int originNode;

    @Column(name = "changed_at", nullable = false)
    private Instant changedAt;
}
