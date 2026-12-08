package com.nanya.school.catalog;

import com.nanya.school.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

/** Matière : Mathématiques, Français, SVT... */
@Entity
@Table(name = "subjects")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Subject extends BaseEntity {

    @Column(nullable = false, unique = true)
    private String code;

    @Column(nullable = false)
    private String name;

    @Column(length = 1000)
    private String description;

    private String icon;

    private String color;

    /** Coefficient utilisé pour la moyenne générale du bulletin. */
    @Builder.Default
    private double coefficient = 1.0;
}
