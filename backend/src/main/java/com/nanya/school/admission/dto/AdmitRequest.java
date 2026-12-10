package com.nanya.school.admission.dto;

import jakarta.validation.constraints.Email;

/** Valider l'inscription : classe d'affectation et email de l'élève (générés si absents). */
public record AdmitRequest(Long schoolClassId, @Email String studentEmail) {
}
