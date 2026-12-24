package com.nanya.school.auth.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

/** Inscription publique : uniquement élève ou parent. */
public record RegisterRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 6, message = "Le mot de passe doit contenir au moins 6 caractères") String password,
        String phone,
        @NotNull @Pattern(regexp = "STUDENT|PARENT", message = "Le rôle doit être STUDENT ou PARENT") String role,
        LocalDate birthDate,
        Long levelId,
        /** Lycéen uniquement. */
        String series,
        /** Code de l'établissement choisi. */
        @NotBlank(message = "Choisissez un établissement") String schoolCode) {
}
