package com.nanya.school.sync.dto;

import tools.jackson.databind.JsonNode;

/** Une donnée transmise entre serveurs : son état complet, ou sa suppression. */
public record SyncRecord(String type, Long id, Long schoolId, boolean deleted, JsonNode data) {
}
