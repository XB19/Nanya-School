package com.nanya.school.finance;

public enum PaymentMethod {
    /** Versement au guichet d'une banque (bordereau). */
    BANQUE,
    /** Virement bancaire. */
    VIREMENT,
    MOBILE_MONEY,
    /** Espèces à la caisse de l'établissement (validé immédiatement). */
    CAISSE
}
