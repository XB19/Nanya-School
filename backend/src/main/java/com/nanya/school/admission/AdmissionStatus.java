package com.nanya.school.admission;

public enum AdmissionStatus {
    /** Demande reçue, pièces pas encore vérifiées. */
    SOUMIS,
    /** Il manque au moins une pièce obligatoire. */
    INCOMPLET,
    /** Toutes les pièces obligatoires ont été vérifiées. */
    COMPLET,
    /** Élève inscrit : compte créé. */
    ADMIS,
    REFUSE
}
