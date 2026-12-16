package com.nanya.school.sync.dto;

import java.util.List;

/** Résultat de l'application d'un lot : données appliquées, ignorées (version plus récente déjà présente), conflits. */
public record ApplyResult(int applied, int skipped, List<String> conflicts) {
}
