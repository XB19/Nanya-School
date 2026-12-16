package com.nanya.school.common;

import com.nanya.school.sync.NodeId;
import com.nanya.school.sync.SyncContext;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@MappedSuperclass
public abstract class BaseEntity {

    /** Unique sur tous les serveurs (plateforme et serveurs locaux des écoles). */
    @Id
    @NodeId
    private Long id;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant updatedAt;

    // Les données reçues d'un autre serveur gardent leurs dates d'origine (utilisées pour départager
    // deux modifications concurrentes : la plus récente l'emporte).
    @PrePersist
    protected void onCreate() {
        if (SyncContext.isApplying() && createdAt != null) return;
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        if (SyncContext.isApplying()) return;
        updatedAt = Instant.now();
    }
}
