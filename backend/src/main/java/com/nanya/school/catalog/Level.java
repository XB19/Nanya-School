package com.nanya.school.catalog;

import com.nanya.school.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

/** Niveau scolaire : CP1, CE2, 6e, 3e, Terminale... */
@Entity
@Table(name = "levels")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Level extends BaseEntity {

    @Column(nullable = false, unique = true)
    private String code;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Cycle cycle;

    /** Ordre d'affichage (1 = CP1). */
    private int position;
}
