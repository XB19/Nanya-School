package com.nanya.school.sync.dto;

import java.util.List;

/** Lot de modifications ; {@code cursor} est la position à redemander la prochaine fois. */
public record SyncBatch(Long schoolId, List<SyncRecord> records, long cursor, boolean hasMore) {
}
