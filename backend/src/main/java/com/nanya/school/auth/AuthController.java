package com.nanya.school.auth;

import com.nanya.school.auth.dto.AuthResponse;
import com.nanya.school.auth.dto.LoginRequest;
import com.nanya.school.auth.dto.RegisterRequest;
import com.nanya.school.school.SchoolService;
import com.nanya.school.security.JwtService;
import com.nanya.school.tenant.TenantContext;
import com.nanya.school.user.Role;
import com.nanya.school.user.User;
import com.nanya.school.user.UserService;
import com.nanya.school.user.dto.CreateUserRequest;
import com.nanya.school.user.dto.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Authentification")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserService userService;
    private final SchoolService schoolService;

    @Operation(summary = "Créer un compte élève ou parent")
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        long schoolId = schoolService.activeByCode(req.schoolCode()).getId();
        User user = TenantContext.callAs(schoolId, () -> userService.create(new CreateUserRequest(req.firstName(),
                req.lastName(), req.email(), req.password(), req.phone(), Role.valueOf(req.role()), req.birthDate(),
                req.levelId(), req.series())));
        return toResponse(user);
    }

    @Operation(summary = "Connexion : retourne un jeton JWT")
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        var auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.email().toLowerCase(), req.password()));
        return toResponse((User) auth.getPrincipal());
    }

    private AuthResponse toResponse(User user) {
        return new AuthResponse(jwtService.generateToken(user), "Bearer", jwtService.getExpirationMs(),
                UserResponse.from(user));
    }
}
