package com.nanya.school.user.dto;

import com.nanya.school.user.Role;
import com.nanya.school.user.User;

import java.time.LocalDate;

public record UserResponse(Long id, String firstName, String lastName, String email, String phone, Role role,
                           boolean enabled, LocalDate birthDate, Long levelId, String levelName,
                           Long schoolClassId, String schoolClassName, String series) {

    public static UserResponse from(User u) {
        return new UserResponse(u.getId(), u.getFirstName(), u.getLastName(), u.getEmail(), u.getPhone(),
                u.getRole(), u.isEnabled(), u.getBirthDate(),
                u.getLevel() != null ? u.getLevel().getId() : null,
                u.getLevel() != null ? u.getLevel().getName() : null,
                u.getSchoolClass() != null ? u.getSchoolClass().getId() : null,
                u.getSchoolClass() != null ? u.getSchoolClass().getName() : null,
                u.getSeries());
    }
}
