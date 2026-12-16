package com.nanya.school.school.dto;

import jakarta.validation.constraints.NotBlank;

/** Informations de l'établissement modifiables par son administrateur (le code ne change pas). */
public record SchoolRequest(@NotBlank String name, String city, String address, String phone, String email,
                            @NotBlank String currency, @NotBlank String studentEmailDomain) {
}
