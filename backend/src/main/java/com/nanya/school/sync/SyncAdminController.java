package com.nanya.school.sync;

import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.school.SchoolService;
import com.nanya.school.sync.dto.SyncStatusDto;
import com.nanya.school.tenant.TenantContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "Synchronisation")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SyncAdminController {

    private final SyncSettings settings;
    private final SyncClient client;
    private final SyncService service;
    private final SyncNodeService nodeService;
    private final SyncConflictRepository conflicts;
    private final SchoolService schoolService;

    @Operation(summary = "[Public] Rôle de ce serveur : plateforme en ligne ou serveur local d'une école")
    @GetMapping("/public/node")
    public Map<String, Object> node() {
        return Map.of("mode", settings.mode().name(), "nodeId", settings.nodeId());
    }

    @Operation(summary = "État de la synchronisation de l'école")
    @GetMapping("/sync/status")
    @PreAuthorize("hasRole('ADMIN')")
    public SyncStatusDto status() {
        return build();
    }

    @Operation(summary = "Serveur local : synchroniser maintenant")
    @PostMapping("/sync/run")
    @PreAuthorize("hasRole('ADMIN')")
    public SyncStatusDto run() {
        if (!settings.isLocal()) throw new BadRequestException("La synchronisation se lance depuis le serveur local de l'école");
        client.runOnce();
        return build();
    }

    private SyncStatusDto build() {
        long schoolId = TenantContext.current();
        var recent = conflicts.findTop50BySchoolIdOrderByOccurredAtDesc(schoolId).stream()
                .map(c -> new SyncStatusDto.ConflictDto(c.getId(), c.getDirection(), c.getMessage(), c.getOccurredAt()))
                .toList();
        long conflictCount = conflicts.countBySchoolId(schoolId);
        if (settings.isLocal()) {
            SyncState st = client.state();
            long pending = st.isInitialized() ? service.pendingOwnChanges(schoolId, st.getPushCursor(), settings.nodeId()) : 0;
            return new SyncStatusDto("LOCAL", settings.nodeId(), st.getSchoolName(), st.isInitialized(),
                    st.getLastAttemptAt(), st.getLastSuccessAt(), st.getLastError(), pending, List.of(), recent, conflictCount);
        }
        return new SyncStatusDto("CLOUD", 0, schoolService.current().getName(), true, null, null, null, 0,
                nodeService.list(schoolId), recent, conflictCount);
    }
}
