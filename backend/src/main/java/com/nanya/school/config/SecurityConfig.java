package com.nanya.school.config;

import com.nanya.school.security.JwtAuthenticationFilter;
import com.nanya.school.sync.SyncNodeAuthFilter;
import com.nanya.school.school.SchoolService;
import com.nanya.school.tenant.TenantContext;
import com.nanya.school.user.Role;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import org.springframework.security.authentication.DisabledException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtFilter;
    private final SyncNodeAuthFilter syncNodeFilter;

    @Value("${nanya.cors.allowed-origins}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(c -> c.configurationSource(corsConfigurationSource()))
                .headers(h -> h.frameOptions(f -> f.sameOrigin())) // console H2
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                        .requestMatchers("/h2-console/**", "/actuator/health", "/error").permitAll()
                        // Le catalogue est consultable sans compte
                        .requestMatchers(HttpMethod.GET, "/api/levels/**", "/api/subjects/**").permitAll()
                        // Liste des écoles proposées à l'inscription en ligne
                        .requestMatchers(HttpMethod.GET, "/api/public/**").permitAll()
                        // Pré-inscription en ligne et suivi de dossier sans compte
                        .requestMatchers(HttpMethod.POST, "/api/admissions").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/admissions/track", "/api/admissions/required-documents").permitAll()
                        // Notifications des passerelles de paiement (signature vérifiée par PaymentGateway)
                        .requestMatchers(HttpMethod.POST, "/api/payments/gateway/callback").permitAll()
                        // Serveurs locaux des écoles (clé secrète vérifiée par SyncNodeAuthFilter)
                        .requestMatchers("/api/sync/node/**").hasRole("SYNC_NODE")
                        .anyRequest().authenticated())
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(syncNodeFilter, JwtAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public UserDetailsService userDetailsService(UserRepository userRepository) {
        // Connexion : l'école n'est pas encore connue, l'email (unique sur la plateforme) la détermine.
        return email -> TenantContext.callAsRoot(() -> userRepository.findByEmailIgnoreCase(email))
                .orElseThrow(() -> new UsernameNotFoundException("Utilisateur introuvable"));
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(UserDetailsService uds, PasswordEncoder encoder,
                                                       SchoolService schoolService) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(uds);
        provider.setPasswordEncoder(encoder);
        // École désactivée par la plateforme : connexion refusée. Vérifié après le mot de passe, pour ne rien
        // révéler à qui ne le connaît pas (le compte désactivé reste vérifié par les contrôles par défaut).
        provider.setPostAuthenticationChecks(details -> {
            if (details instanceof User user && user.getRole() != Role.SUPER_ADMIN
                    && !schoolService.isActive(user.getSchoolId())) {
                throw new DisabledException("Cet établissement est désactivé");
            }
        });
        return new ProviderManager(provider);
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(Arrays.stream(allowedOrigins.split(",")).map(String::trim).toList());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
