package com.nanya.school.admission.dto;

/**
 * Comptes créés à l'admission. Les mots de passe provisoires ne sont renvoyés qu'une seule fois :
 * l'administration les remet à la famille, qui les change depuis son profil.
 */
public record AdmitResult(AdmissionDto application, Long studentId, String studentEmail, String studentPassword,
                          Long parentId, String parentEmail, String parentPassword, boolean parentAlreadyExisted) {
}
