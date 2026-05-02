package com.loanAccountandDisbursement.config;

import com.loanAccountandDisbursement.security.GatewayHeaderFilter;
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

                        // ── Loan Account ──────────────────────────────────
                        // Operations creates accounts, Admin oversees
                        .requestMatchers(HttpMethod.POST,
                                "/loanaccount/**").hasAnyRole("OPERATIONS")
                        .requestMatchers(HttpMethod.GET,
                                "/loanaccount/**").hasAnyRole("OPERATIONS")

                        // ── Disbursement ──────────────────────────────────
                        // Operations initiates disbursement
                        // Admin can override
                        .requestMatchers(HttpMethod.POST,
                                "/disbursement/**").hasAnyRole("OPERATIONS")

                        // ── Everything else authenticated ──────────────────
                        .anyRequest().authenticated()
                )
                .addFilterBefore(gatewayHeaderFilter,
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}