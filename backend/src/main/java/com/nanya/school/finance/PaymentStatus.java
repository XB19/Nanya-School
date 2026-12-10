package com.nanya.school.finance;

public enum PaymentStatus {
    /** Déclaré (bordereau, référence mobile money…), en attente de rapprochement bancaire. */
    EN_ATTENTE,
    /** Encaissement confirmé : reçu émis. */
    VALIDE,
    /** Refusé : introuvable en banque, bordereau falsifié, doublon… */
    REJETE
}
