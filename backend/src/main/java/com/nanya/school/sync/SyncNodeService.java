package com.nanya.school.sync;

import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.school.SchoolRepository;
import com.nanya.school.sync.dto.NewSyncNodeDto;
import com.nanya.school.sync.dto.SyncNodeDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/** Plateforme : serveurs locaux des écoles. */
@Service
@RequiredArgsConstructor
@Transactional
public class SyncNodeService {

    private final SyncNodeRepository nodes;
    private final SchoolRepository schools;

    @Transactional(readOnly = true)
    public List<SyncNodeDto> list(Long schoolId) {
        return nodes.findBySchoolIdOrderByNodeNumberAsc(schoolId).stream().map(SyncNodeDto::from).toList();
    }

    public NewSyncNodeDto create(Long schoolId, String name, String platformUrl) {
        var school = schools.findById(schoolId).orElseThrow(() -> new ResourceNotFoundException("École", schoolId));
        int number = nodes.maxNodeNumber() + 1;
        if (number >= NodeIdGenerator.MAX_NODES) throw new BadRequestException("Nombre maximal de serveurs locaux atteint");
        String key = SyncKeys.newKey();
        SyncNode n = new SyncNode();
        n.setNodeNumber(number);
        n.setSchoolId(school.getId());
        n.setName(name == null || name.isBlank() ? "Serveur de " + school.getName() : name.trim());
        n.setKeyHash(SyncKeys.hash(key));
        nodes.save(n);
        String config = String.join("\n",
                "SPRING_PROFILES_ACTIVE=local",
                "SYNC_CLOUD_URL=" + platformUrl,
                "SYNC_NODE_ID=" + number,
                "SYNC_NODE_KEY=" + key);
        return new NewSyncNodeDto(SyncNodeDto.from(n), key, config);
    }

    public SyncNodeDto setActive(int number, boolean active) {
        SyncNode n = nodes.findById(number).orElseThrow(() -> new ResourceNotFoundException("Serveur local", (long) number));
        n.setActive(active);
        return SyncNodeDto.from(n);
    }

    public void touch(int number, boolean push) {
        nodes.findById(number).ifPresent(n -> {
            Instant now = Instant.now();
            n.setLastSeenAt(now);
            if (push) n.setLastPushAt(now);
            else n.setLastPullAt(now);
        });
    }
}
