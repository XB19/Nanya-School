package com.nanya.school.admission;

import com.nanya.school.common.TenantEntity;
import jakarta.persistence.*;
import lombok.*;

/** Pièce demandée pour une inscription (acte de naissance, bulletin, photo…). Configurable par l'administration. */
@Entity
@Table(name = "required_documents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RequiredDocument extends TenantEntity {

    @Column(nullable = false)
    private String label;

    private String description;

    @Builder.Default
    private boolean mandatory = true;

    @Builder.Default
    private boolean active = true;

    @Builder.Default
    private int position = 0;
}
