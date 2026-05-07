package com.loancore360.loan_servicing_service.config;

import com.loancore360.loan_servicing_service.security.GatewayHeaderFilter;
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

                        // ── Actuator ──────────────────────────────────────
                        .requestMatchers("/actuator/**").permitAll()
                        .requestMatchers("/api/v1/schedules/internal/**").authenticated()
                        .requestMatchers("/api/v1/servicing/internal/**").authenticated()
                        // ── Repayments ────────────────────────────────────
                        // OPERATIONS records and manages repayments
                        .requestMatchers(HttpMethod.POST,
                                "/api/v1/repayments/**").hasRole("OPERATIONS")
                        .requestMatchers(HttpMethod.PATCH,
                                "/api/v1/repayments/**").hasRole("OPERATIONS")
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/repayments/**").hasRole("OPERATIONS")

                        // ── Repayment Schedule ────────────────────────────
                        // OPERATIONS generates and manages EMI schedules
                        .requestMatchers(HttpMethod.POST,
                                "/api/v1/schedules/**").hasRole("OPERATIONS")
                        .requestMatchers(HttpMethod.PATCH,
                                "/api/v1/schedules/**").hasRole("OPERATIONS")
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/schedules/**").hasRole("OPERATIONS")

                        // ── Interest Accrual ──────────────────────────────
                        // OPERATIONS records and manages interest accruals
                        .requestMatchers(HttpMethod.POST,
                                "/api/v1/accruals/**").hasRole("OPERATIONS")
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/accruals/**").hasRole("OPERATIONS")
                        .requestMatchers(HttpMethod.DELETE,
                                "/api/v1/accruals/**").hasRole("OPERATIONS")

                        // ── Everything else authenticated ──────────────────
                        .anyRequest().authenticated()
                )
                .addFilterBefore(gatewayHeaderFilter,
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}