package com.nanya.school.catalog;

import com.nanya.school.common.TenantEntity;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "courses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Course extends TenantEntity {

    @Column(nullable = false)
    private String title;

    @Column(length = 2000)
    private String description;

    private String coverImageUrl;

    @ManyToOne(optional = false)
    @JoinColumn(name = "subject_id")
    private Subject subject;

    @ManyToOne(optional = false)
    @JoinColumn(name = "level_id")
    private Level level;

    /** Lycée uniquement : A4, C, D ou CD. Vide : cours commun à toutes les séries. */
    private String series;

    @ManyToOne
    @JoinColumn(name = "teacher_id")
    private User teacher;

    @Builder.Default
    private boolean published = false;

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    @Builder.Default
    private List<Lesson> lessons = new ArrayList<>();

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<Resource> resources = new ArrayList<>();
}
