package com.loancore360.product_service.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
// Activates Spring Security web security
// Without this annotation Spring Security stays inactive

@EnableMethodSecurity
// Activates @PreAuthorize on controller methods
// Without this, @PreAuthorize is ignored entirely
// This is the annotation that makes hasRole() work on endpoints

@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
                // DISABLE CSRF
                .csrf(AbstractHttpConfigurer::disable)
                // WHY: CSRF protection is for browser-based session auth
                // JWT is stateless — token sent explicitly in header
                // CSRF attacks don't apply to JWT — safe to disable

                // SESSION POLICY — STATELESS
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // WHY: JWT = stateless auth
                // Server stores NO session data between requests
                // Every request must carry its own JWT token
                // Spring Security must NOT create or use HttpSession

                // ENDPOINT AUTHORIZATION RULES
                .authorizeHttpRequests(auth -> auth

                                // Actuator health — public, no auth needed
                                // Kubernetes and load balancers call this to check if service is up
                                .requestMatchers("/actuator/health").permitAll()

                                // All other endpoints — must be authenticated
                                // Specific role checks are done via @PreAuthorize on each method
                                .anyRequest().authenticated()
                        // WHY: This catches everything not explicitly permitted above
                        // If no valid JWT → 401 Unauthorized before even reaching controller
                )

                // REGISTER JWT FILTER
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class);
        // addFilterBefore = run JwtAuthenticationFilter BEFORE
        // Spring's default UsernamePasswordAuthenticationFilter
        // WHY: Our filter must run first to set the authentication
        // in SecurityContextHolder before any authorization checks happen

        return http.build();
    }
}