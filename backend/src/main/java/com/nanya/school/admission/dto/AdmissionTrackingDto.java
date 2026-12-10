package com.nanya.school.admission.dto;

import com.nanya.school.admission.AdmissionApplication;
import com.nanya.school.admission.AdmissionStatus;

import java.time.Instant;
import java.util.List;

/** Vue publique d'un dossier (suivi par la famille) : pas de données internes. */
public record AdmissionTrackingDto(String reference, String studentName, String levelName, String academicYear,
                                   AdmissionStatus status, List<String> missingDocuments, String rejectionReason,
                                   Instant createdAt) {
    public static AdmissionTrackingDto from(AdmissionApplication a) {
        return new AdmissionTrackingDto(a.getReference(), a.getStudentFullName(), a.getLevel().getName(),
                a.getAcademicYear(), a.getStatus(),
                a.getDocuments().stream().filter(d -> d.isMandatory() && !d.isProvided()).map(d -> d.getLabel()).toList(),
                a.getRejectionReason(), a.getCreatedAt());
    }
}
