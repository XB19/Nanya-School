package com.nanya.school.finance.dto;

import java.util.List;

/** Résultat de l'import d'un relevé : lignes lues, rapprochées automatiquement, restées en suspens, erreurs. */
public record ImportResultDto(String batch, int imported, int duplicates, int matched, int unmatched,
                              List<String> errors) {
}
