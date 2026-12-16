package com.nanya.school.catalog;

import com.nanya.school.common.TenantEntity;
import jakarta.persistence.*;
import lombok.*;

/** Ressource pédagogique complémentaire (fiche PDF, vidéo, lien...). */
@Entity
@Table(name = "resources")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Resource extends TenantEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id")
    private Course course;

    @Column(nullable = false)
    private String title;

    @Column(length = 1000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ResourceType type;

    @Column(nullable = false, length = 2000)
    private String url;
}
