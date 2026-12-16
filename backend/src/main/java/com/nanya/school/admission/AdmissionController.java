package com.nanya.school.admission;

import com.nanya.school.admission.dto.*;
import com.nanya.school.school.SchoolService;
import com.nanya.school.tenant.TenantContext;
import com.nanya.school.user.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "Inscriptions", description = "Pré-inscription en ligne, suivi des dossiers et admission")
@RestController
@RequestMapping("/api/admissions")
@RequiredArgsConstructor
public class AdmissionController {

    private final AdmissionService service;
    private final CurrentUserService currentUser;
    private final SchoolService schoolService;

    // ----- Public (sans compte) : l'école est désignée par son code (paramètre « school ») -----

    @Operation(summary = "[Public] Pièces à fournir pour une inscription dans une école")
    @GetMapping("/required-documents")
    public List<RequiredDocumentDto> requiredDocuments(@RequestParam String school) {
        return TenantContext.callAs(schoolId(school), () -> service.requiredDocuments(true));
    }

    @Operation(summary = "[Public] Déposer une demande d'inscription en ligne dans une école")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AdmissionTrackingDto submit(@RequestParam String school, @Valid @RequestBody AdmissionRequest req) {
        return TenantContext.callAs(schoolId(school), () -> {
            AdmissionDto dto = service.submit(req, "EN_LIGNE");
            return service.track(dto.reference(), dto.guardianEmail());
        });
    }

    @Operation(summary = "[Public] Suivre un dossier (école + référence + email du responsable)")
    @GetMapping("/track")
    public AdmissionTrackingDto track(@RequestParam String school, @RequestParam String reference,
                                      @RequestParam String email) {
        return TenantContext.callAs(schoolId(school), () -> service.track(reference, email));
    }

    private long schoolId(String code) {
        return schoolService.activeByCode(code).getId();
    }

    // ----- Administration -----

    @Operation(summary = "Enregistrer un dossier déposé au guichet")
    @PostMapping("/desk")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public AdmissionDto desk(@Valid @RequestBody AdmissionRequest req) {
        return service.submit(req, "GUICHET");
    }

    @Operation(summary = "Dossiers d'une année (filtre par statut)")
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<AdmissionDto> list(@RequestParam(required = false) String academicYear,
                                   @RequestParam(required = false) AdmissionStatus status) {
        return service.list(academicYear, status);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public AdmissionDto detail(@PathVariable Long id) {
        return service.detail(id);
    }

    @Operation(summary = "Cocher les pièces reçues et vérifiées")
    @PatchMapping("/{id}/documents")
    @PreAuthorize("hasRole('ADMIN')")
    public AdmissionDto documents(@PathVariable Long id, @RequestBody Map<String, List<Long>> body) {
        return service.updateDocuments(id, body.getOrDefault("providedDocumentIds", List.of()));
    }

    @PatchMapping("/{id}/notes")
    @PreAuthorize("hasRole('ADMIN')")
    public AdmissionDto notes(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.updateNotes(id, body.get("notes"));
    }

    @Operation(summary = "Admettre : crée les comptes élève et parent, affecte la classe")
    @PostMapping("/{id}/admit")
    @PreAuthorize("hasRole('ADMIN')")
    public AdmitResult admit(@PathVariable Long id, @Valid @RequestBody AdmitRequest req) {
        return service.admit(currentUser.get(), id, req);
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public AdmissionDto reject(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.reject(currentUser.get(), id, body.get("reason"));
    }

    // ----- Paramétrage des pièces -----

    @GetMapping("/settings/documents")
    @PreAuthorize("hasRole('ADMIN')")
    public List<RequiredDocumentDto> allDocuments() {
        return service.requiredDocuments(false);
    }

    @PostMapping("/settings/documents")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public RequiredDocumentDto addDocument(@Valid @RequestBody RequiredDocumentDto dto) {
        return service.saveDocument(null, dto);
    }

    @PutMapping("/settings/documents/{docId}")
    @PreAuthorize("hasRole('ADMIN')")
    public RequiredDocumentDto updateDocument(@PathVariable Long docId, @Valid @RequestBody RequiredDocumentDto dto) {
        return service.saveDocument(docId, dto);
    }
}
