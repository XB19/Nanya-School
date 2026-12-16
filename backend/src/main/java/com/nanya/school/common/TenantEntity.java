package com.nanya.school.common;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.TenantId;

/**
 * Donnée appartenant à une école. {@code school_id} est renseigné automatiquement avec l'école courante
 * (voir {@link com.nanya.school.tenant.TenantContext}) et toutes les requêtes sont filtrées sur cette école.
 */
@Getter
@Setter
@MappedSuperclass
public abstract class TenantEntity extends BaseEntity {

    @TenantId
    @Column(name = "school_id", nullable = false, updatable = false)
    private Long schoolId;
}
