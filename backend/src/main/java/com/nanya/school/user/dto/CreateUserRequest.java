package com.nanya.school.user.dto;

import com.nanya.school.user.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateUserRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 6, message = "Le mot de passe doit contenir au moins 6 caractères") String password,
        String phone,
        @NotNull Role role,
        LocalDate birthDate,
        Long levelId,
        /** Lycéen uniquement. */
        String series) {
}
