package com.nanya.school.security;

import com.nanya.school.school.SchoolService;
import com.nanya.school.tenant.TenantContext;
import com.nanya.school.user.Role;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final SchoolService schoolService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")
                && SecurityContextHolder.getContext().getAuthentication() == null) {
            String email = jwtService.extractValidSubject(header.substring(7));
            if (email != null) {
                // L'école n'est pas encore connue : recherche sur toute la plateforme.
                TenantContext.callAsRoot(() -> userRepository.findByEmailIgnoreCase(email))
                        .filter(User::isEnabled)
                        .filter(u -> u.getRole() == Role.SUPER_ADMIN || schoolService.isActive(u.getSchoolId()))
                        .ifPresent(user -> {
                            var auth = new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
                            auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                            SecurityContextHolder.getContext().setAuthentication(auth);
                        });
            }
        }
        chain.doFilter(request, response);
    }
}
