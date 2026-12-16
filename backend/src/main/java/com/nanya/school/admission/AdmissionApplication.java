package com.nanya.school.admission;

import com.nanya.school.catalog.Level;
import com.nanya.school.common.TenantEntity;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Dossier d'inscription déposé en ligne ou au guichet. */
@Entity
@Table(name = "admission_applications",
        uniqueConstraints = @UniqueConstraint(columnNames = {"school_id", "reference"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdmissionApplication extends TenantEntity {

    /** Numéro de dossier communiqué à la famille (ex. INS-2026-0007), unique dans l'école. */
    @Column(nullable = false)
    private String reference;

    @Column(name = "academic_year", nullable = false)
    private String academicYear;

    @ManyToOne(optional = false)
    @JoinColumn(name = "level_id")
    private Level level;

    @Column(nullable = false)
    private String studentFirstName;

    @Column(nullable = false)
    private String studentLastName;

    private LocalDate birthDate;

    private String gender;

    private String previousSchool;

    @Column(nullable = false)
    private String guardianFirstName;

    @Column(nullable = false)
    private String guardianLastName;

    @Column(nullable = false)
    private String guardianEmail;

    private String guardianPhone;

    /** Lien avec l'élève : père, mère, tuteur… */
    private String guardianRelation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private AdmissionStatus status = AdmissionStatus.SOUMIS;

    /** "EN_LIGNE" ou "GUICHET". */
    @Builder.Default
    private String channel = "EN_LIGNE";

    @Column(length = 2000)
    private String notes;

    private String rejectionReason;

    @ElementCollection
    @CollectionTable(name = "admission_documents", joinColumns = @JoinColumn(name = "application_id"))
    @OrderColumn(name = "doc_order")
    @Builder.Default
    private List<AdmissionDocument> documents = new ArrayList<>();

    /** Compte élève créé à l'admission. */
    @ManyToOne
    @JoinColumn(name = "student_id")
    private User student;

    @ManyToOne
    @JoinColumn(name = "processed_by_id")
    private User processedBy;

    private Instant processedAt;

    public String getStudentFullName() {
        return studentFirstName + " " + studentLastName;
    }
}
