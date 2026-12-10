package com.nanya.school.finance;

public enum PaymentSource {
    /** Saisi par le service financier. */
    GUICHET,
    /** Déclaré à distance par le parent ou l'élève. */
    EN_LIGNE,
    /** Confirmé automatiquement par une passerelle de paiement (mobile money, banque). */
    PASSERELLE
}
