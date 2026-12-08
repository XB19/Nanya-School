package com.nanya.school.grading.dto;

import java.util.Map;

/** Appréciation générale + appréciations par matière (clé = subjectId). */
public record AppreciationRequest(String generalAppreciation, Map<Long, String> subjectAppreciations) {
}
