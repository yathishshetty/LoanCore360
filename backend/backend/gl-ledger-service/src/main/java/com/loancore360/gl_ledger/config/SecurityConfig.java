package com.loancore360.gl_ledger.config;

import com.loancore360.gl_ledger.security.JwtAuthenticationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                // Disable CSRF — not needed for stateless REST APIs
                .csrf(csrf -> csrf.disable())

                // STATELESS — no sessions. Every request must carry JWT token.
                // Server never stores session state between requests.
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                .authorizeHttpRequests(auth -> auth

                        // Actuator health endpoint — always open (for monitoring)
                        .requestMatchers("/actuator/**").permitAll()

                        // POST entries — OPERATIONS and ADMIN only
                        // (only ops officers and admins post GL entries)
                        .requestMatchers(
                                org.springframework.http.HttpMethod.POST,
                                "/api/v1/ledger/entries")
                        .hasAnyRole("OPERATIONS", "ADMIN")

                        // GET endpoints — broader access (officers can view)
                        .requestMatchers(
                                org.springframework.http.HttpMethod.GET,
                                "/api/v1/ledger/**")
                        .hasAnyRole("OPERATIONS", "ADMIN", "BRANCH_OFFICER", "APPROVER")

                        // Everything else needs authentication
                        .anyRequest().authenticated()
                )

                // Register JWT filter BEFORE Spring's default username/password filter
                // This ensures JWT is checked first on every request
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}