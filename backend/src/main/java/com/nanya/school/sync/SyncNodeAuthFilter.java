package com.nanya.school.sync;

import com.nanya.school.school.SchoolService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/** Plateforme : authentifie les serveurs locaux sur /api/sync/node/** (en-têtes X-Nanya-Node et X-Nanya-Key). */
@Component
@RequiredArgsConstructor
public class SyncNodeAuthFilter extends OncePerRequestFilter {

    public static final String NODE_HEADER = "X-Nanya-Node";
    public static final String KEY_HEADER = "X-Nanya-Key";

    private final SyncNodeRepository nodes;
    private final SchoolService schoolService;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/sync/node/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String number = request.getHeader(NODE_HEADER);
        String key = request.getHeader(KEY_HEADER);
        if (number != null && key != null && number.matches("\\d{1,3}")) {
            nodes.findById(Integer.parseInt(number))
                    .filter(SyncNode::isActive)
                    .filter(n -> SyncKeys.matches(key, n.getKeyHash()))
                    .filter(n -> schoolService.isActive(n.getSchoolId()))
                    .ifPresent(n -> SecurityContextHolder.getContext().setAuthentication(
                            new UsernamePasswordAuthenticationToken(new SyncNodePrincipal(n.getNodeNumber(), n.getSchoolId()),
                                    null, List.of(new SimpleGrantedAuthority("ROLE_SYNC_NODE")))));
        }
        chain.doFilter(request, response);
    }
}
