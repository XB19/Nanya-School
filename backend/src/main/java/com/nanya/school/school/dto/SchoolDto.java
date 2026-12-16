package com.nanya.school.school.dto;

import com.nanya.school.school.School;

public record SchoolDto(Long id, String name, String code, String city, String address, String phone, String email,
                        String currency, String studentEmailDomain, boolean active,
                        /** L'école a déjà des barèmes ou des paiements (changer de monnaie ne les convertit pas). */
                        boolean hasFinancialData) {

    public static SchoolDto from(School s, boolean hasFinancialData) {
        return new SchoolDto(s.getId(), s.getName(), s.getCode(), s.getCity(), s.getAddress(), s.getPhone(),
                s.getEmail(), s.getCurrency(), s.getStudentEmailDomain(), s.isActive(), hasFinancialData);
    }
}
