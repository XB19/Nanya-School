package com.nanya.school.catalog;

import com.nanya.school.catalog.dto.LevelDto;
import com.nanya.school.catalog.dto.SubjectDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Catalogue - niveaux et matières")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogService catalog;

    @Operation(summary = "Lister les niveaux (filtre optionnel par cycle)")
    @GetMapping("/levels")
    public List<LevelDto> levels(@RequestParam(required = false) Cycle cycle) {
        return catalog.levels(cycle);
    }

    @PostMapping("/levels")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public LevelDto createLevel(@Valid @RequestBody LevelDto dto) {
        return catalog.saveLevel(null, dto);
    }

    @PutMapping("/levels/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public LevelDto updateLevel(@PathVariable Long id, @Valid @RequestBody LevelDto dto) {
        return catalog.saveLevel(id, dto);
    }

    @DeleteMapping("/levels/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public void deleteLevel(@PathVariable Long id) {
        catalog.deleteLevel(id);
    }

    @Operation(summary = "Lister les matières")
    @GetMapping("/subjects")
    public List<SubjectDto> subjects() {
        return catalog.subjects();
    }

    @PostMapping("/subjects")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public SubjectDto createSubject(@Valid @RequestBody SubjectDto dto) {
        return catalog.saveSubject(null, dto);
    }

    @PutMapping("/subjects/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public SubjectDto updateSubject(@PathVariable Long id, @Valid @RequestBody SubjectDto dto) {
        return catalog.saveSubject(id, dto);
    }

    @DeleteMapping("/subjects/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public void deleteSubject(@PathVariable Long id) {
        catalog.deleteSubject(id);
    }
}
