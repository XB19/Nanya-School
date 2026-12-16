package com.nanya.school.sync;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

/** Serveur local : où en est la synchronisation avec la plateforme (une seule ligne). */
@Entity
@Table(name = "sync_state")
@Getter
@Setter
public class SyncState {

    public static final long SINGLETON = 1L;

    @Id
    private Long id = SINGLETON;

    /** École de ce serveur (connue après la première synchronisation). */
    private Long schoolId;

    private String schoolName;

    /** Copie initiale des données de l'école reçue. */
    private boolean initialized;

    /** Dernière position envoyée du journal local. */
    private long pushCursor;

    /** Dernière position reçue du journal de la plateforme. */
    private long pullCursor;

    private Instant lastAttemptAt;

    private Instant lastSuccessAt;

    @Column(length = 1000)
    private String lastError;
}
