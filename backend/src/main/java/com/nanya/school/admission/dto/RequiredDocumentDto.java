package com.nanya.school.admission.dto;

import com.nanya.school.admission.RequiredDocument;
import jakarta.validation.constraints.NotBlank;

public record RequiredDocumentDto(Long id, @NotBlank String label, String description, boolean mandatory,
                                  boolean active, int position) {
    public static RequiredDocumentDto from(RequiredDocument d) {
        return new RequiredDocumentDto(d.getId(), d.getLabel(), d.getDescription(), d.isMandatory(), d.isActive(),
                d.getPosition());
    }
}
