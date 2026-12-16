package com.nanya.school.school;

import com.nanya.school.admission.AdmissionService;
import com.nanya.school.school.dto.CreateSchoolRequest;
import com.nanya.school.school.dto.SchoolDto;
import com.nanya.school.school.dto.SchoolOverviewDto;
import com.nanya.school.school.dto.SchoolRequest;
import com.nanya.school.tenant.TenantContext;
import com.nanya.school.user.Role;
import com.nanya.school.user.UserService;
import com.nanya.school.user.dto.CreateUserRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Administration de la plateforme NANYA : création et suivi des écoles. */
@Tag(name = "Plateforme", description = "Gestion des écoles (super-administrateur)")
@RestController
@RequestMapping("/api/platform/schools")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class PlatformController {

    private final SchoolService schoolService;
    private final UserService userService;
    private final AdmissionService admissionService;

    @Operation(summary = "Écoles de la plateforme et leurs effectifs")
    @GetMapping
    public List<SchoolOverviewDto> list() {
        return schoolService.overview();
    }

    @Operation(summary = "Créer une école et son premier administrateur")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SchoolDto create(@Valid @RequestBody CreateSchoolRequest req) {
        School school = schoolService.create(req);
        // Les comptes et paramètres de la nouvelle école sont créés « dans » cette école.
        TenantContext.runAs(school.getId(), () -> {
            userService.create(new CreateUserRequest(req.adminFirstName(), req.adminLastName(), req.adminEmail(),
                    req.adminPassword(), null, Role.ADMIN, null, null));
            admissionService.createDefaultDocuments();
        });
        return schoolService.toDto(school);
    }

    @PutMapping("/{id}")
    public SchoolDto update(@PathVariable Long id, @Valid @RequestBody SchoolRequest req) {
        return schoolService.update(id, req);
    }

    @Operation(summary = "Activer / désactiver une école")
    @PatchMapping("/{id}/active")
    public SchoolDto setActive(@PathVariable Long id, @RequestParam boolean value) {
        return schoolService.setActive(id, value);
    }
}
