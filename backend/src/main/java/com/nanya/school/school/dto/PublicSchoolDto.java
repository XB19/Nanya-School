package com.nanya.school.school.dto;

import com.nanya.school.school.School;

/** Ce qu'un visiteur sans compte voit d'une école (choix de l'établissement à l'inscription). */
public record PublicSchoolDto(String code, String name, String city) {

    public static PublicSchoolDto from(School s) {
        return new PublicSchoolDto(s.getCode(), s.getName(), s.getCity());
    }
}
