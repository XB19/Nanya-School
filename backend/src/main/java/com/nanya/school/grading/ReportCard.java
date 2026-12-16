package com.nanya.school.grading;

import com.nanya.school.catalog.Level;
import com.nanya.school.common.TenantEntity;
import com.nanya.school.common.Term;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/** Bulletin trimestriel. */
@Entity
@Table(name = "report_cards",
        uniqueConstraints = @UniqueConstraint(columnNames = {"student_id", "term", "academicYear"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReportCard extends TenantEntity {

    @ManyToOne(optional = false)
    @JoinColumn(name = "student_id")
    private User student;

    @ManyToOne
    @JoinColumn(name = "level_id")
    private Level level;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Term term;

    @Column(nullable = false)
    private String academicYear;

    private Double generalAverage;

    /** Rang dans le niveau (null si non calculé). */
    @Column(name = "level_rank")
    private Integer rank;

    private Integer classSize;

    @Column(length = 2000)
    private String generalAppreciation;

    @Builder.Default
    private boolean published = false;

    private Instant publishedAt;

    @OneToMany(mappedBy = "reportCard", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<ReportCardEntry> entries = new ArrayList<>();
}
