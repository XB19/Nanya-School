package com.nanya.school.user;

import com.nanya.school.user.dto.CreateUserRequest;
import com.nanya.school.user.dto.UpdateProfileRequest;
import com.nanya.school.user.dto.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Utilisateurs")
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final CurrentUserService currentUser;

    @Operation(summary = "Profil de l'utilisateur connecté")
    @GetMapping("/me")
    public UserResponse me() {
        return UserResponse.from(currentUser.get());
    }

    @Operation(summary = "Mettre à jour son profil")
    @PutMapping("/me")
    public UserResponse updateMe(@RequestBody UpdateProfileRequest req) {
        return UserResponse.from(userService.updateProfile(currentUser.get(), req));
    }

    @Operation(summary = "Changer son mot de passe")
    @PatchMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody com.nanya.school.user.dto.ChangePasswordRequest req) {
        userService.changePassword(currentUser.get(), req.currentPassword(), req.newPassword());
    }

    @Operation(summary = "Lister les utilisateurs (filtre optionnel par rôle)")
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public List<UserResponse> list(@RequestParam(required = false) Role role) {
        return userService.list(role).stream().map(UserResponse::from).toList();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public UserResponse get(@PathVariable Long id) {
        return UserResponse.from(userService.getById(id));
    }

    @Operation(summary = "Créer un compte (admin)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse create(@Valid @RequestBody CreateUserRequest req) {
        return UserResponse.from(userService.create(req));
    }

    @Operation(summary = "Activer / désactiver un compte")
    @PatchMapping("/{id}/enabled")
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse setEnabled(@PathVariable Long id, @RequestParam boolean value) {
        return UserResponse.from(userService.setEnabled(id, value));
    }

    @Operation(summary = "Affecter un élève à un niveau (et à une série au lycée)")
    @PatchMapping("/{studentId}/level/{levelId}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public UserResponse assignLevel(@PathVariable Long studentId, @PathVariable Long levelId,
                                    @RequestParam(required = false) String series) {
        return UserResponse.from(userService.assignLevel(studentId, levelId, series));
    }

    @Operation(summary = "Rattacher un élève à un parent")
    @PostMapping("/{parentId}/children/{childId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void linkChild(@PathVariable Long parentId, @PathVariable Long childId) {
        userService.linkParentToChild(parentId, childId);
    }

    @DeleteMapping("/{parentId}/children/{childId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void unlinkChild(@PathVariable Long parentId, @PathVariable Long childId) {
        userService.unlinkParentFromChild(parentId, childId);
    }
}
