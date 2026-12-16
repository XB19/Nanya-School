package com.nanya.school.sync;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

/** Plateforme : serveur local d'une école autorisé à se synchroniser (clé secrète, stockée hachée). */
@Entity
@Table(name = "sync_nodes")
@Getter
@Setter
public class SyncNode {

    /** Numéro du serveur (1 à 999), utilisé dans ses identifiants. */
    @Id
    private Integer nodeNumber;

    @Column(name = "school_id", nullable = false)
    private Long schoolId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String keyHash;

    private boolean active = true;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    private Instant lastSeenAt;

    private Instant lastPushAt;

    private Instant lastPullAt;
}
