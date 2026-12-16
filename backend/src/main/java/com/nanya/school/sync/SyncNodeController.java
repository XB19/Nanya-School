package com.nanya.school.sync;

import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.sync.dto.ApplyResult;
import com.nanya.school.sync.dto.SyncBatch;
import com.nanya.school.sync.dto.SyncRecord;
import com.nanya.school.tenant.TenantContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;

/**
 * Plateforme : protocole utilisé par les serveurs locaux des écoles. Un serveur local ne lit et n'écrit que
 * les données de son école ; les données communes (niveaux, matières) et la fiche de l'école ne sont
 * modifiables que sur la plateforme.
 */
@Tag(name = "Synchronisation (serveurs locaux)")
@RestController
@RequestMapping("/api/sync/node")
@RequiredArgsConstructor
public class SyncNodeController {

    private final SyncSettings settings;
    private final SyncService service;
    private final SyncApplier applier;
    private final SyncNodeService nodeService;
    private final EntityCodec codec;

    @Operation(summary = "Copie complète des données de l'école (première synchronisation)")
    @GetMapping("/snapshot")
    public SyncBatch snapshot(@AuthenticationPrincipal SyncNodePrincipal node) {
        requireCloud();
        SyncBatch batch = TenantContext.callAs(node.schoolId(), () -> service.snapshot(node.schoolId()));
        nodeService.touch(node.nodeNumber(), false);
        return batch;
    }

    @Operation(summary = "Modifications faites sur la plateforme depuis la position donnée")
    @GetMapping("/changes")
    public SyncBatch changes(@AuthenticationPrincipal SyncNodePrincipal node, @RequestParam long cursor) {
        requireCloud();
        SyncBatch batch = TenantContext.callAs(node.schoolId(),
                () -> service.changesFor(node.schoolId(), cursor, node.nodeNumber()));
        nodeService.touch(node.nodeNumber(), false);
        return batch;
    }

    @Operation(summary = "Envoyer les modifications faites sur le serveur local")
    @PostMapping("/changes")
    public ApplyResult push(@AuthenticationPrincipal SyncNodePrincipal node, @RequestBody List<SyncRecord> records) {
        requireCloud();
        List<SyncRecord> accepted = new ArrayList<>();
        List<String> refused = new ArrayList<>();
        for (SyncRecord r : records) {
            String problem = check(node, r);
            if (problem == null) {
                try {
                    if (SyncableTypes.scopeOf(codec.typeOf(r.type())) != SyncableTypes.Scope.TENANT) {
                        problem = "donnée modifiable uniquement sur la plateforme";
                    }
                } catch (IllegalArgumentException e) {
                    problem = "type de donnée inconnu";
                }
            }
            if (problem == null) accepted.add(r);
            else refused.add(r.type() + " n° " + r.id() + " : " + problem);
        }
        ApplyResult result = applier.apply(node.schoolId(), node.nodeNumber(), accepted,
                "reçu du serveur local n° " + node.nodeNumber());
        nodeService.touch(node.nodeNumber(), true);
        List<String> conflicts = new ArrayList<>(refused);
        conflicts.addAll(result.conflicts());
        return new ApplyResult(result.applied(), result.skipped(), conflicts);
    }

    /** Un serveur local ne peut envoyer que des données de son école. */
    private static String check(SyncNodePrincipal node, SyncRecord r) {
        if (r.type() == null || r.id() == null) return "enregistrement incomplet";
        if (r.schoolId() == null || r.schoolId() != node.schoolId()) return "donnée d'une autre école";
        if (!r.deleted() && r.data() == null) return "contenu manquant";
        return null;
    }

    private void requireCloud() {
        if (settings.isLocal()) throw new ResourceNotFoundException("Service disponible sur la plateforme uniquement");
    }
}
