package com.loancore360.m22.config;

import com.loancore360.m22.security.GatewayHeaderFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final GatewayHeaderFilter gatewayHeaderFilter;

    public SecurityConfig(GatewayHeaderFilter gatewayHeaderFilter) {
        this.gatewayHeaderFilter = gatewayHeaderFilter;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(
                        SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth

                        // ── Swagger / OpenAPI ─────────────────────────────
                        .requestMatchers(
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/api-docs/**",
                                "/v3/api-docs/**"
                        ).permitAll()

                        // ── Actuator ──────────────────────────────────────
                        .requestMatchers("/actuator/**").permitAll()
                        .requestMatchers("/api/v1/applications/internal/**").authenticated()
                        // ── Customers ─────────────────────────────────────
                        .requestMatchers(HttpMethod.POST,
                                "/api/v1/customers/**").hasAnyRole("BRANCH_OFFICER", "ADMIN")
                        .requestMatchers(HttpMethod.PUT,
                                "/api/v1/customers/**").hasAnyRole("BRANCH_OFFICER", "ADMIN")
                        .requestMatchers(HttpMethod.PATCH,
                                "/api/v1/customers/**").hasAnyRole("BRANCH_OFFICER", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE,
                                "/api/v1/customers/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/customers/**").hasAnyRole(
                                "BRANCH_OFFICER", "ADMIN", "CUSTOMER", "APPROVER")

                        // ── Loan Applications ─────────────────────────────
                        .requestMatchers(HttpMethod.POST,
                                "/api/v1/applications/**").hasAnyRole("BRANCH_OFFICER", "ADMIN")
                        .requestMatchers(HttpMethod.PUT,
                                "/api/v1/applications/**").hasAnyRole("BRANCH_OFFICER", "ADMIN")
                        .requestMatchers(HttpMethod.PATCH,
                                "/api/v1/applications/**").hasAnyRole("BRANCH_OFFICER", "ADMIN", "APPROVER")
                        .requestMatchers(HttpMethod.DELETE,
                                "/api/v1/applications/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/applications/**").hasAnyRole(
                                "BRANCH_OFFICER", "ADMIN", "CUSTOMER", "APPROVER")

                        // ── Loan Documents ────────────────────────────────
                        .requestMatchers(HttpMethod.POST,
                                "/api/v1/applications/*/documents/**").hasAnyRole("BRANCH_OFFICER", "ADMIN")
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/applications/*/documents/**").hasAnyRole(
                                "BRANCH_OFFICER", "ADMIN", "APPROVER")
                        .requestMatchers(HttpMethod.PATCH,
                                "/api/v1/applications/*/documents/**").hasAnyRole("BRANCH_OFFICER", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE,
                                "/api/v1/applications/*/documents/**").hasRole("ADMIN")

                        // ── Global Documents ──────────────────────────────
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/documents/**").hasRole("ADMIN")

                        // ── Everything else must be authenticated ─────────
                        .anyRequest().authenticated()
                )
                // ✅ GatewayHeaderFilter replaces JwtAuthenticationFilter
                // No JWT parsing — reads X-User-Id, X-Role, X-Username from gateway
                .addFilterBefore(gatewayHeaderFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}