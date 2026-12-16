package com.nanya.school.sync;

import com.nanya.school.common.BaseEntity;
import com.nanya.school.school.School;
import com.nanya.school.sync.dto.SyncBatch;
import com.nanya.school.sync.dto.SyncRecord;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Prépare les lots à envoyer à l'autre serveur. À appeler dans le contexte de l'école concernée
 * ({@code TenantContext.callAs}), pour que seules ses données soient lues.
 */
@Service
@RequiredArgsConstructor
public class SyncService {

    static final int PAGE_SIZE = 500;

    private final SyncJournalRepository journal;
    private final EntityCodec codec;

    @PersistenceContext
    private EntityManager em;

    /** Copie complète des données d'une école (première synchronisation d'un serveur local). */
    @Transactional(readOnly = true)
    public SyncBatch snapshot(long schoolId) {
        long cursor = journal.maxSeq(); // lu avant les données : une modification concurrente sera renvoyée ensuite
        List<SyncRecord> out = new ArrayList<>();
        for (Class<?> type : codec.allTypes()) {
            switch (SyncableTypes.scopeOf(type)) {
                case SCHOOL -> {
                    School s = em.find(School.class, schoolId);
                    if (s != null) out.add(codec.toRecord(s));
                }
                case GLOBAL, TENANT -> em.createQuery("select e from " + type.getSimpleName() + " e", BaseEntity.class)
                        .getResultList().forEach(e -> out.add(codec.toRecord(e)));
            }
        }
        return new SyncBatch(schoolId, out, cursor, false);
    }

    /** Plateforme : modifications de l'école faites ailleurs que sur le serveur demandeur. */
    @Transactional(readOnly = true)
    public SyncBatch changesFor(long schoolId, long cursor, int requesterNode) {
        return build(schoolId, journal.forNode(schoolId, cursor, requesterNode, PageRequest.of(0, PAGE_SIZE)), cursor);
    }

    /** Serveur local : ses propres modifications, pas encore envoyées. */
    @Transactional(readOnly = true)
    public SyncBatch ownChanges(long schoolId, long cursor, int selfNode) {
        return build(schoolId, journal.ownChanges(schoolId, cursor, selfNode, PageRequest.of(0, PAGE_SIZE)), cursor);
    }

    @Transactional(readOnly = true)
    public long pendingOwnChanges(long schoolId, long cursor, int selfNode) {
        return journal.countOwnChanges(schoolId, cursor, selfNode);
    }

    /**
     * Une donnée modifiée plusieurs fois n'est envoyée qu'une fois, dans son état actuel, à la place de sa
     * première modification (une donnée est toujours créée après celles dont elle dépend).
     */
    private SyncBatch build(long schoolId, List<SyncJournalEntry> entries, long cursor) {
        Map<String, SyncJournalEntry> unique = new LinkedHashMap<>();
        for (SyncJournalEntry e : entries) unique.putIfAbsent(e.getEntityType() + ":" + e.getEntityId(), e);
        List<SyncRecord> out = new ArrayList<>();
        for (SyncJournalEntry e : unique.values()) {
            Class<?> type;
            try {
                type = codec.typeOf(e.getEntityType());
            } catch (IllegalArgumentException unknown) {
                continue;
            }
            Object entity = em.find(type, e.getEntityId());
            out.add(entity == null
                    ? new SyncRecord(e.getEntityType(), e.getEntityId(), e.getSchoolId(), true, null)
                    : codec.toRecord((BaseEntity) entity));
        }
        long next = entries.isEmpty() ? cursor : entries.get(entries.size() - 1).getSeq();
        return new SyncBatch(schoolId, out, next, entries.size() == PAGE_SIZE);
    }
}
