package com.nanya.school.sync;

import com.nanya.school.sync.dto.ApplyResult;
import com.nanya.school.sync.dto.SyncBatch;
import com.nanya.school.sync.dto.SyncRecord;
import com.nanya.school.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

/**
 * Serveur local : synchronise l'école avec la plateforme en ligne, toutes les minutes et à la demande.
 * <ol>
 *   <li>Première fois : copie complète des données de l'école depuis la plateforme.</li>
 *   <li>Envoi des modifications faites localement depuis le dernier envoi.</li>
 *   <li>Réception des modifications faites sur la plateforme depuis la dernière réception.</li>
 * </ol>
 * Sans Internet, l'école continue de travailler sur le serveur local ; les modifications sont envoyées dès
 * que la connexion revient (rien n'est perdu : chaque étape reprend là où elle s'était arrêtée).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SyncClient {

    private static final ParameterizedTypeReference<SyncBatch> BATCH = new ParameterizedTypeReference<>() {
    };

    private final SyncSettings settings;
    private final SyncStateRepository states;
    private final SyncService service;
    private final SyncApplier applier;
    private final SyncConflictRepository conflicts;
    private final TransactionTemplate tx;

    private volatile RestClient client;

    @Scheduled(initialDelayString = "${nanya.sync.initial-delay-ms:5000}", fixedDelayString = "${nanya.sync.interval-ms:60000}")
    public void scheduled() {
        if (settings.isLocal()) runOnce();
    }

    /** Une synchronisation complète (envoi puis réception). Retourne l'état à jour. */
    public synchronized SyncState runOnce() {
        SyncState state = load();
        state.setLastAttemptAt(Instant.now());
        try {
            if (!state.isInitialized()) initialize(state);
            push(state);
            pull(state);
            state.setLastSuccessAt(Instant.now());
            state.setLastError(null);
        } catch (RuntimeException e) {
            String message = describe(e);
            log.warn("Synchronisation impossible : {}", message);
            state.setLastError(message);
        }
        save(state);
        return state;
    }

    public SyncState state() {
        return load();
    }

    // ------------------------------------------------------------------ Étapes

    private void initialize(SyncState state) {
        SyncBatch snapshot = http().get().uri("/api/sync/node/snapshot").retrieve().body(BATCH);
        if (snapshot == null) throw new IllegalStateException("Réponse vide de la plateforme");
        ApplyResult r = applier.apply(snapshot.schoolId(), 0, snapshot.records(), "reçu de la plateforme");
        log.info("Copie initiale reçue : {} données ({} conflits)", r.applied(), r.conflicts().size());
        state.setSchoolId(snapshot.schoolId());
        state.setSchoolName(snapshot.records().stream()
                .filter(x -> "School".equals(x.type()) && x.data() != null)
                .map(x -> x.data().path("name").asString()).findFirst().orElse(null));
        state.setPullCursor(snapshot.cursor());
        state.setInitialized(true);
        save(state);
    }

    private void push(SyncState state) {
        long schoolId = state.getSchoolId();
        while (true) {
            SyncBatch batch = TenantContext.callAs(schoolId,
                    () -> service.ownChanges(schoolId, state.getPushCursor(), settings.nodeId()));
            if (!batch.records().isEmpty()) {
                ApplyResult result = http().post().uri("/api/sync/node/changes").body(batch.records())
                        .retrieve().body(ApplyResult.class);
                if (result != null && !result.conflicts().isEmpty()) {
                    tx.executeWithoutResult(s -> result.conflicts().forEach(c ->
                            conflicts.save(new SyncConflict(schoolId, "refusé par la plateforme", c))));
                }
            }
            state.setPushCursor(batch.cursor());
            save(state);
            if (!batch.hasMore()) return;
        }
    }

    private void pull(SyncState state) {
        long schoolId = state.getSchoolId();
        while (true) {
            long cursor = state.getPullCursor();
            SyncBatch batch = http().get().uri(u -> u.path("/api/sync/node/changes").queryParam("cursor", cursor).build())
                    .retrieve().body(BATCH);
            if (batch == null) throw new IllegalStateException("Réponse vide de la plateforme");
            List<SyncRecord> records = batch.records();
            applier.apply(schoolId, 0, records, "reçu de la plateforme");
            records.stream().filter(r -> "School".equals(r.type()) && r.data() != null && r.id() == schoolId)
                    .findFirst().ifPresent(r -> state.setSchoolName(r.data().path("name").asString()));
            state.setPullCursor(batch.cursor());
            save(state);
            if (!batch.hasMore()) return;
        }
    }

    // ------------------------------------------------------------------ Interne

    private RestClient http() {
        if (client == null) {
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(Duration.ofSeconds(10));
            factory.setReadTimeout(Duration.ofSeconds(120));
            client = RestClient.builder().baseUrl(settings.cloudUrl()).requestFactory(factory)
                    .defaultHeader(SyncNodeAuthFilter.NODE_HEADER, String.valueOf(settings.nodeId()))
                    .defaultHeader(SyncNodeAuthFilter.KEY_HEADER, settings.nodeKey())
                    .build();
        }
        return client;
    }

    private SyncState load() {
        return tx.execute(s -> states.findById(SyncState.SINGLETON).orElseGet(SyncState::new));
    }

    private void save(SyncState state) {
        tx.executeWithoutResult(s -> states.save(state));
    }

    /** Message lisible par l'administration de l'école. */
    static String describe(RuntimeException e) {
        if (e instanceof org.springframework.web.client.HttpStatusCodeException h) {
            int code = h.getStatusCode().value();
            if (code == 401 || code == 403)
                return "La plateforme refuse ce serveur (clé invalide, serveur ou école désactivé) : contactez l'équipe NANYA";
            if (code >= 500) return "La plateforme a rencontré une erreur (" + code + "), nouvel essai automatique";
            return "Réponse inattendue de la plateforme (" + code + ")";
        }
        if (e instanceof org.springframework.web.client.ResourceAccessException)
            return "Plateforme injoignable (pas de connexion Internet ?) : les données restent enregistrées ici "
                    + "et seront envoyées au retour de la connexion";
        return SyncApplier.rootMessage(e);
    }
}
