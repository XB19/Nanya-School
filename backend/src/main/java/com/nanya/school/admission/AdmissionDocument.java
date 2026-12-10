package com.nanya.school.admission;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;

/** Pièce d'un dossier : copie de la pièce demandée au moment du dépôt + état de vérification. */
@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdmissionDocument {

    @Column(name = "document_id")
    private Long documentId;

    @Column(name = "label", nullable = false)
    private String label;

    @Column(name = "mandatory")
    private boolean mandatory;

    /** Pièce reçue et vérifiée par l'administration. */
    @Column(name = "provided")
    private boolean provided;
}
