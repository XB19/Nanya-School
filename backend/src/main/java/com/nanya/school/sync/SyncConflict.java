package com.nanya.school.sync;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Donnée qui n'a pas pu être synchronisée (ex. email déjà utilisé de l'autre côté), à examiner par l'administration. */
@Entity
@Table(name = "sync_conflicts")
@Getter
@NoArgsConstructor
public class SyncConflict {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "school_id")
    private Long schoolId;

    /** « reçu » (de l'autre serveur) ou « envoyé » (refusé par la plateforme). */
    @Column(nullable = false)
    private String direction;

    @Column(nullable = false, length = 1000)
    private String message;

    @Column(nullable = false)
    private Instant occurredAt;

    public SyncConflict(Long schoolId, String direction, String message) {
        this.schoolId = schoolId;
        this.direction = direction;
        this.message = message.length() > 1000 ? message.substring(0, 1000) : message;
        this.occurredAt = Instant.now();
    }
}
