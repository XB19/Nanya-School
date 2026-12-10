package com.nanya.school.admission.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

/** Dépôt d'une demande d'inscription (formulaire public ou guichet). */
public record AdmissionRequest(
        @NotNull Long levelId,
        @NotBlank String studentFirstName,
        @NotBlank String studentLastName,
        @Past LocalDate birthDate,
        String gender,
        String previousSchool,
        @NotBlank String guardianFirstName,
        @NotBlank String guardianLastName,
        @NotBlank @Email String guardianEmail,
        @NotBlank String guardianPhone,
        String guardianRelation,
        String academicYear) {
}
