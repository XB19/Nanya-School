package com.nanya.school.sync;

import com.nanya.school.common.BaseEntity;
import com.nanya.school.common.TenantEntity;
import com.nanya.school.sync.EntityCodec.FieldInfo;
import com.nanya.school.sync.EntityCodec.Kind;
import com.nanya.school.sync.dto.ApplyResult;
import com.nanya.school.sync.dto.SyncRecord;
import com.nanya.school.tenant.TenantContext;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.*;

/**
 * Applique un lot de modifications reçues d'un autre serveur.
 * <ul>
 *   <li>L'ordre d'arrivée n'a pas d'importance : une donnée dont un lien obligatoire vise une donnée pas
 *       encore reçue est mise de côté puis réessayée ; un lien facultatif est complété à la fin du lot.</li>
 *   <li>Conflit (la même donnée modifiée des deux côtés) : la modification la plus récente l'emporte.</li>
 *   <li>Les suppressions sont appliquées après les créations / modifications, des plus récentes aux plus
 *       anciennes (les « enfants » avant les « parents »).</li>
 *   <li>Si le lot échoue (ex. email déjà utilisé), il est rejoué donnée par donnée : seules les données en
 *       échec sont écartées et signalées comme conflits.</li>
 * </ul>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SyncApplier {

    private final EntityCodec codec;
    private final TransactionTemplate tx;
    private final SyncConflictRepository conflicts;

    @PersistenceContext
    private EntityManager em;

    /** À appeler hors transaction : l'école et l'origine des modifications sont fixées ici. */
    public ApplyResult apply(long schoolId, int originNode, List<SyncRecord> records, String direction) {
        if (records.isEmpty()) return new ApplyResult(0, 0, List.of());
        ApplyResult[] result = new ApplyResult[1];
        try {
            SyncContext.runApplying(originNode, () -> TenantContext.runAs(schoolId,
                    () -> result[0] = tx.execute(s -> applyBatch(records))));
            if (!result[0].conflicts().isEmpty()) record(schoolId, direction, result[0].conflicts());
            return result[0];
        } catch (RuntimeException e) {
            log.warn("Lot de synchronisation en échec ({}), application donnée par donnée", rootMessage(e));
        }
        // Rejeu une donnée à la fois : chacune dans sa propre transaction.
        int applied = 0, skipped = 0;
        List<String> problems = new ArrayList<>();
        for (SyncRecord r : ordered(records)) {
            try {
                ApplyResult[] one = new ApplyResult[1];
                SyncContext.runApplying(originNode, () -> TenantContext.runAs(schoolId,
                        () -> one[0] = tx.execute(s -> applyBatch(List.of(r)))));
                applied += one[0].applied();
                skipped += one[0].skipped();
                problems.addAll(one[0].conflicts());
            } catch (RuntimeException e) {
                problems.add(label(r) + " : " + rootMessage(e));
            }
        }
        record(schoolId, direction, problems);
        return new ApplyResult(applied, skipped, problems);
    }

    // ------------------------------------------------------------------ Interne

    private ApplyResult applyBatch(List<SyncRecord> records) {
        Map<Long, Object> present = new HashMap<>();
        List<String> problems = new ArrayList<>();
        List<Runnable> deferredLinks = new ArrayList<>();
        int applied = 0, skipped = 0;

        List<SyncRecord> pending = new ArrayList<>(records.stream().filter(r -> !r.deleted()).toList());
        boolean progress = true;
        while (!pending.isEmpty() && progress) {
            progress = false;
            for (Iterator<SyncRecord> it = pending.iterator(); it.hasNext(); ) {
                SyncRecord r = it.next();
                Class<?> cls = codec.typeOf(r.type());
                if (!mandatoryLinksPresent(cls, r.data(), present)) continue; // réessayé au tour suivant
                it.remove();
                progress = true;
                BaseEntity existing = (BaseEntity) em.find(cls, r.id());
                if (existing != null && isNewer(existing, r.data())) {
                    present.put(r.id(), existing);
                    skipped++;
                    continue;
                }
                BaseEntity entity = existing != null ? existing : (BaseEntity) codec.newInstance(cls);
                if (existing == null) {
                    EntityCodec.write(idField(), entity, r.id());
                    if (entity instanceof TenantEntity t) t.setSchoolId(r.schoolId());
                }
                codec.writeBasics(entity, r.data());
                writeLinks(entity, r.data(), present, deferredLinks);
                if (existing == null) em.persist(entity);
                present.put(r.id(), entity);
                applied++;
            }
        }
        for (SyncRecord r : pending) problems.add(label(r) + " : donnée liée introuvable");
        deferredLinks.forEach(Runnable::run);

        // Suppressions dans l'ordre où elles ont eu lieu (journal) : les dépendants partent avant leur parent.
        for (SyncRecord r : records.stream().filter(SyncRecord::deleted).toList()) {
            Object e = em.find(codec.typeOf(r.type()), r.id());
            if (e != null) {
                em.remove(e);
                em.flush();
                applied++;
            }
        }
        em.flush();
        return new ApplyResult(applied, skipped, problems);
    }

    private boolean mandatoryLinksPresent(Class<?> cls, JsonNode data, Map<Long, Object> present) {
        for (FieldInfo f : codec.fields(cls)) {
            if (f.kind() != Kind.REF || f.nullable()) continue;
            JsonNode id = data.get(f.name());
            if (id != null && !id.isNull() && !exists(f.target(), id.asLong(), present)) return false;
        }
        return true;
    }

    private void writeLinks(Object entity, JsonNode data, Map<Long, Object> present, List<Runnable> deferred) {
        for (FieldInfo f : codec.fields(SyncableTypes.entityClass(entity.getClass()))) {
            JsonNode node = data.get(f.name());
            if (node == null) continue;
            if (f.kind() == Kind.REF) {
                if (node.isNull()) {
                    EntityCodec.write(f.field(), entity, null);
                } else if (exists(f.target(), node.asLong(), present)) {
                    EntityCodec.write(f.field(), entity, reference(f.target(), node.asLong(), present));
                } else {
                    // Lien facultatif vers une donnée du même lot pas encore traitée : complété à la fin.
                    long id = node.asLong();
                    EntityCodec.write(f.field(), entity, null);
                    deferred.add(() -> {
                        if (exists(f.target(), id, present)) {
                            EntityCodec.write(f.field(), entity, reference(f.target(), id, present));
                        }
                    });
                }
            } else if (f.kind() == Kind.REFS) {
                List<Long> ids = new ArrayList<>();
                node.forEach(n -> ids.add(n.asLong()));
                deferred.add(() -> {
                    @SuppressWarnings("unchecked")
                    Collection<Object> current = (Collection<Object>) EntityCodec.read(f.field(), entity);
                    if (current == null) {
                        current = new HashSet<>();
                        EntityCodec.write(f.field(), entity, current);
                    }
                    current.clear();
                    for (Long id : ids) if (exists(f.target(), id, present)) current.add(reference(f.target(), id, present));
                });
            }
        }
    }

    private boolean exists(Class<?> type, long id, Map<Long, Object> present) {
        if (present.containsKey(id)) return true;
        Object found = em.find(type, id);
        if (found != null) present.put(id, found);
        return found != null;
    }

    private Object reference(Class<?> type, long id, Map<Long, Object> present) {
        Object o = present.get(id);
        return o != null ? o : em.getReference(type, id);
    }

    /** La version déjà présente est plus récente que celle reçue : on la garde. */
    private static boolean isNewer(BaseEntity existing, JsonNode data) {
        JsonNode incoming = data.get("updatedAt");
        if (existing.getUpdatedAt() == null || incoming == null || incoming.isNull()) return false;
        return existing.getUpdatedAt().isAfter(Instant.parse(incoming.asString()));
    }

    private static List<SyncRecord> ordered(List<SyncRecord> records) {
        List<SyncRecord> out = new ArrayList<>(records.stream().filter(r -> !r.deleted()).toList());
        out.addAll(records.stream().filter(SyncRecord::deleted).toList());
        return out;
    }

    private static java.lang.reflect.Field idField() {
        try {
            var f = BaseEntity.class.getDeclaredField("id");
            f.setAccessible(true);
            return f;
        } catch (NoSuchFieldException e) {
            throw new IllegalStateException(e);
        }
    }

    private void record(long schoolId, String direction, List<String> problems) {
        if (problems.isEmpty()) return;
        try {
            tx.executeWithoutResult(s -> problems.forEach(p -> conflicts.save(new SyncConflict(schoolId, direction, p))));
        } catch (RuntimeException e) {
            log.error("Conflits de synchronisation non enregistrés : {}", problems, e);
        }
    }

    private static String label(SyncRecord r) {
        return r.type() + " n° " + r.id() + (r.deleted() ? " (suppression)" : "");
    }

    static String rootMessage(Throwable e) {
        Throwable t = e;
        while (t.getCause() != null && t.getCause() != t) t = t.getCause();
        String m = t.getMessage() == null ? t.getClass().getSimpleName() : t.getMessage();
        return m.length() > 300 ? m.substring(0, 300) + "…" : m;
    }
}
