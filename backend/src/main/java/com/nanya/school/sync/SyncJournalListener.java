package com.nanya.school.sync;

import com.nanya.school.common.BaseEntity;
import com.nanya.school.common.TenantEntity;
import com.nanya.school.school.School;
import jakarta.annotation.PostConstruct;
import jakarta.persistence.EntityManagerFactory;
import lombok.RequiredArgsConstructor;
import org.hibernate.engine.spi.SessionImplementor;
import org.hibernate.engine.spi.EntityEntry;
import org.hibernate.engine.spi.SharedSessionContractImplementor;
import org.hibernate.engine.spi.TransactionCompletionCallbacks;
import org.hibernate.event.service.spi.EventListenerRegistry;
import org.hibernate.event.spi.*;
import org.hibernate.internal.SessionFactoryImpl;
import org.hibernate.persister.entity.EntityPersister;
import org.springframework.stereotype.Component;

import java.sql.PreparedStatement;
import java.sql.Timestamp;
import java.time.Instant;

/**
 * Note chaque création, modification et suppression de donnée dans le journal de synchronisation, dans la
 * même transaction que la modification elle-même (rien n'est noté si la transaction échoue).
 */
@Component
@RequiredArgsConstructor
public class SyncJournalListener implements PostInsertEventListener, PostUpdateEventListener,
        PostDeleteEventListener, PostCollectionRecreateEventListener, PostCollectionUpdateEventListener,
        PostCollectionRemoveEventListener {

    private final EntityManagerFactory entityManagerFactory;
    private final SyncSettings settings;

    @PostConstruct
    void register() {
        EventListenerRegistry registry = entityManagerFactory.unwrap(SessionFactoryImpl.class)
                .getServiceRegistry().requireService(EventListenerRegistry.class);
        registry.appendListeners(EventType.POST_INSERT, this);
        registry.appendListeners(EventType.POST_UPDATE, this);
        registry.appendListeners(EventType.POST_DELETE, this);
        registry.appendListeners(EventType.POST_COLLECTION_RECREATE, this);
        registry.appendListeners(EventType.POST_COLLECTION_UPDATE, this);
        registry.appendListeners(EventType.POST_COLLECTION_REMOVE, this);
    }

    @Override
    public void onPostInsert(PostInsertEvent event) {
        record(event.getSession(), event.getEntity(), false);
    }

    @Override
    public void onPostUpdate(PostUpdateEvent event) {
        record(event.getSession(), event.getEntity(), false);
    }

    @Override
    public void onPostDelete(PostDeleteEvent event) {
        record(event.getSession(), event.getEntity(), true);
    }

    // Liens parent ↔ enfant, pièces d'un dossier… : la donnée propriétaire de la collection est renvoyée.
    @Override
    public void onPostRecreateCollection(PostCollectionRecreateEvent event) {
        recordOwner(event);
    }

    @Override
    public void onPostUpdateCollection(PostCollectionUpdateEvent event) {
        recordOwner(event);
    }

    @Override
    public void onPostRemoveCollection(PostCollectionRemoveEvent event) {
        recordOwner(event);
    }

    @Override
    public boolean requiresPostCommitHandling(EntityPersister persister) {
        return false;
    }

    private void recordOwner(AbstractCollectionEvent event) {
        Object owner = event.getAffectedOwnerOrNull();
        if (owner == null) return;
        EntityEntry entry = event.getSession().getPersistenceContextInternal().getEntry(owner);
        if (entry != null && !entry.getStatus().isDeletedOrGone()) {
            record(event.getSession(), owner, false);
        }
    }

    private void record(SharedSessionContractImplementor session, Object entity, boolean deleted) {
        if (!(entity instanceof BaseEntity e) || !SyncableTypes.isSyncable(e.getClass()) || e.getId() == null) return;
        Long schoolId = e instanceof TenantEntity t ? t.getSchoolId() : e instanceof School s ? s.getId() : null;
        Integer from = SyncContext.applyingFrom();
        int origin = from != null ? from : settings.nodeId();
        String type = SyncableTypes.nameOf(e.getClass());
        Long id = e.getId();
        Instant now = Instant.now();
        ((SessionImplementor) session).getActionQueue().registerCallback(
                (TransactionCompletionCallbacks.BeforeCompletionCallback) s -> ((SessionImplementor) s).doWork(connection -> {
                    try (PreparedStatement ps = connection.prepareStatement("insert into sync_journal "
                            + "(school_id, entity_type, entity_id, deleted, origin_node, changed_at) values (?, ?, ?, ?, ?, ?)")) {
                        if (schoolId == null) ps.setNull(1, java.sql.Types.BIGINT);
                        else ps.setLong(1, schoolId);
                        ps.setString(2, type);
                        ps.setLong(3, id);
                        ps.setBoolean(4, deleted);
                        ps.setInt(5, origin);
                        ps.setTimestamp(6, Timestamp.from(now));
                        ps.executeUpdate();
                    }
                }));
    }
}
