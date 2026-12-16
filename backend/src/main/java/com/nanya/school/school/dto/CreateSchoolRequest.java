package com.nanya.school.school.dto;

import jakarta.validation.constraints.*;

/** Création d'une école par la plateforme, avec le compte de son premier administrateur. */
public record CreateSchoolRequest(
        @NotBlank String name,
        @NotBlank @Pattern(regexp = "[a-z0-9][a-z0-9-]{1,30}",
                message = "Le code ne contient que des minuscules, chiffres et tirets (2 à 31 caractères)") String code,
        String city, String address, String phone, String email,
        String currency, String studentEmailDomain,
        @NotBlank String adminFirstName,
        @NotBlank String adminLastName,
        @NotBlank @Email String adminEmail,
        @NotBlank @Size(min = 6, message = "Le mot de passe doit contenir au moins 6 caractères") String adminPassword) {
}
