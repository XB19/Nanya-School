package com.nanya.school.school;

import com.nanya.school.admission.AdmissionService;
import com.nanya.school.school.dto.CreateSchoolRequest;
import com.nanya.school.school.dto.SchoolDto;
import com.nanya.school.school.dto.SchoolOverviewDto;
import com.nanya.school.school.dto.SchoolRequest;
import com.nanya.school.sync.SyncNodeService;
import com.nanya.school.sync.dto.NewSyncNodeDto;
import com.nanya.school.sync.dto.SyncNodeDto;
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
    private final SyncNodeService nodeService;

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
                    req.adminPassword(), null, Role.ADMIN, null, null, null));
            admissionService.createDefaultDocuments();
        });
        return schoolService.toDto(school);
    }

    @PutMapping("/{id}")
    public SchoolDto update(@PathVariable Long id, @Valid @RequestBody SchoolRequest req) {
        return schoolService.update(id, req);
    }

    // ----- Serveurs locaux (architecture hybride) -----

    @Operation(summary = "Serveurs locaux d'une école")
    @GetMapping("/{id}/nodes")
    public List<SyncNodeDto> nodes(@PathVariable Long id) {
        return nodeService.list(id);
    }

    @Operation(summary = "Autoriser un serveur local pour une école (la clé n'est affichée qu'une fois)")
    @PostMapping("/{id}/nodes")
    @ResponseStatus(HttpStatus.CREATED)
    public NewSyncNodeDto addNode(@PathVariable Long id, @RequestBody java.util.Map<String, String> body,
                                  jakarta.servlet.http.HttpServletRequest request) {
        String platformUrl = body.getOrDefault("platformUrl", "");
        if (platformUrl.isBlank()) {
            platformUrl = request.getScheme() + "://" + request.getServerName() + ":" + request.getServerPort();
        }
        return nodeService.create(id, body.get("name"), platformUrl);
    }

    @Operation(summary = "Activer / désactiver un serveur local")
    @PatchMapping("/nodes/{number}/active")
    public SyncNodeDto setNodeActive(@PathVariable int number, @RequestParam boolean value) {
        return nodeService.setActive(number, value);
    }

    @Operation(summary = "Activer / désactiver une école")
    @PatchMapping("/{id}/active")
    public SchoolDto setActive(@PathVariable Long id, @RequestParam boolean value) {
        return schoolService.setActive(id, value);
    }
}
