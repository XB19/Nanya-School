package com.nanya.school.admission.dto;

import com.nanya.school.admission.AdmissionApplication;
import com.nanya.school.admission.AdmissionDocument;
import com.nanya.school.admission.AdmissionStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record AdmissionDto(Long id, String reference, String academicYear, Long levelId, String levelName,
                           String studentFirstName, String studentLastName, LocalDate birthDate, String gender,
                           String previousSchool, String guardianFirstName, String guardianLastName,
                           String guardianEmail, String guardianPhone, String guardianRelation,
                           AdmissionStatus status, String channel, String notes, String rejectionReason,
                           List<AdmissionDocument> documents, int providedCount, int mandatoryMissing,
                           Long studentId, String processedByName, Instant processedAt, Instant createdAt) {
    public static AdmissionDto from(AdmissionApplication a) {
        int provided = (int) a.getDocuments().stream().filter(AdmissionDocument::isProvided).count();
        int missing = (int) a.getDocuments().stream().filter(d -> d.isMandatory() && !d.isProvided()).count();
        return new AdmissionDto(a.getId(), a.getReference(), a.getAcademicYear(), a.getLevel().getId(),
                a.getLevel().getName(), a.getStudentFirstName(), a.getStudentLastName(), a.getBirthDate(),
                a.getGender(), a.getPreviousSchool(), a.getGuardianFirstName(), a.getGuardianLastName(),
                a.getGuardianEmail(), a.getGuardianPhone(), a.getGuardianRelation(), a.getStatus(), a.getChannel(),
                a.getNotes(), a.getRejectionReason(), List.copyOf(a.getDocuments()), provided, missing,
                a.getStudent() != null ? a.getStudent().getId() : null,
                a.getProcessedBy() != null ? a.getProcessedBy().getFullName() : null,
                a.getProcessedAt(), a.getCreatedAt());
    }
}
