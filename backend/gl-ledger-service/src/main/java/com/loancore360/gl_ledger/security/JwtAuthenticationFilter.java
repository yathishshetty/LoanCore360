package com.loancore360.gl_ledger.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.security.SignatureException; // Important: Use the security package
import org.springframework.security.core.context.SecurityContextHolder;
import java.io.IOException;
import java.util.List;

// OncePerRequestFilter — guaranteed to run exactly once per HTTP request
// (Spring can sometimes call filters multiple times — this prevents that)
@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    // OncePerRequestFilter — Spring guarantees this runs exactly ONCE per request
    // Not twice, not zero times — exactly once

    private final JwtUtil jwtUtil;
    private final JwtService jwtService;
    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        // Step 1: Read Authorization header
        String authHeader = request.getHeader("Authorization");
        // e.g. "Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQi..."

        // Step 2: No token → skip this filter
        // SecurityConfig will decide if the endpoint needs auth or not

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            // No token → pass request along without setting authentication
            // Spring Security will then reject it if endpoint requires auth
            return;
        }

        try {
            // Step 3: Extract token (remove "Bearer " prefix — 7 characters)
            String token = authHeader.substring(7);

            // Step 4: Extract username and role from token
            String username = jwtService.extractUsername(token);
            String role = jwtService.extractRole(token);

            // Step 5: Only set auth if not already authenticated
            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {

                // Build Spring's authority string
                // Spring Security expects "ROLE_ADMIN", "ROLE_OPERATIONS" etc.
                // Identity-service stores "ADMIN", "OPERATIONS" etc. in token
                // So we add "ROLE_" prefix here
                String authority = (role != null) ? "ROLE_" + role : "ROLE_OPERATIONS";

                // Create authentication token with:
                // - principal (username)
                // - credentials (null — we don't need password here)
                // - authorities (roles)
                UsernamePasswordAuthenticationToken authToken =
                        new UsernamePasswordAuthenticationToken(
                                username, null,
                                List.of(new SimpleGrantedAuthority(authority)));

                // Attach request details (IP, session) to the auth token
                authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                // Put user identity into SecurityContext
                // This is the "locker" that holds who the user is for this request
                // @PreAuthorize reads from here to check roles
                SecurityContextHolder.getContext().setAuthentication(authToken);
            }

        } catch (ExpiredJwtException e) {
            // Token is valid but expired (past 24 hours)
            SecurityContextHolder.clearContext();
        } catch (MalformedJwtException | SignatureException e) {
            // Token is tampered with or completely invalid
            SecurityContextHolder.clearContext();
        }

        // Step 6: Continue to next filter/controller

        filterChain.doFilter(request, response);
    }
}
