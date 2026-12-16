package com.nanya.school.sync.dto;

import com.nanya.school.sync.SyncNode;

import java.time.Instant;

public record SyncNodeDto(int nodeNumber, Long schoolId, String name, boolean active, Instant createdAt,
                          Instant lastSeenAt, Instant lastPushAt, Instant lastPullAt) {

    public static SyncNodeDto from(SyncNode n) {
        return new SyncNodeDto(n.getNodeNumber(), n.getSchoolId(), n.getName(), n.isActive(), n.getCreatedAt(),
                n.getLastSeenAt(), n.getLastPushAt(), n.getLastPullAt());
    }
}
