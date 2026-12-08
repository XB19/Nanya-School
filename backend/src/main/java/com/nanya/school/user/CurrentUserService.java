package com.nanya.school.user;

import com.nanya.school.common.exception.ForbiddenException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final UserRepository userRepository;

    /** Utilisateur connecté, rechargé depuis la base (entité gérée). */
    public User get() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof User principal)) {
            throw new ForbiddenException("Authentification requise");
        }
        return userRepository.findById(principal.getId())
                .orElseThrow(() -> new ForbiddenException("Utilisateur introuvable"));
    }
}
