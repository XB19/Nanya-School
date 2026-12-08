package com.nanya.school.user.dto;

import java.time.LocalDate;

public record UpdateProfileRequest(String firstName, String lastName, String phone, LocalDate birthDate) {
}
