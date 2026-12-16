package com.nanya.school.school;

import com.nanya.school.school.dto.PublicSchoolDto;
import com.nanya.school.school.dto.SchoolDto;
import com.nanya.school.school.dto.SchoolRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Établissement")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SchoolController {

    private final SchoolService service;

    @Operation(summary = "[Public] Écoles ouvertes aux inscriptions en ligne")
    @GetMapping("/public/schools")
    public List<PublicSchoolDto> publicSchools() {
        return service.publicList();
    }

    @Operation(summary = "Mon établissement")
    @GetMapping("/school")
    public SchoolDto current() {
        return service.currentDto();
    }

    @Operation(summary = "[Public] Monnaies proposées pour les frais de scolarité")
    @GetMapping("/public/currencies")
    public List<Currencies.Currency> currencies() {
        return Currencies.ALL;
    }

    @Operation(summary = "Modifier les informations de l'établissement")
    @PutMapping("/school")
    @PreAuthorize("hasRole('ADMIN')")
    public SchoolDto update(@Valid @RequestBody SchoolRequest req) {
        return service.updateCurrent(req);
    }
}
