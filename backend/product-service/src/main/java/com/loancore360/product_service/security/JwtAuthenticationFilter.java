package com.loancore360.product_service.security;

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

import java.io.IOException;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    // OncePerRequestFilter — Spring guarantees this runs exactly ONCE per request
    // Not twice, not zero times — exactly once

    private final JwtUtil jwtUtil;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        // STEP 1 — Read the Authorization header
        String authHeader = request.getHeader("Authorization");
        // e.g. "Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQi..."

        // STEP 2 — Check if header exists and starts with "Bearer "
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            // No token → pass request along without setting authentication
            // Spring Security will then reject it if endpoint requires auth
            return;
        }

        // STEP 3 — Extract the token (remove "Bearer " prefix)
        String token = authHeader.substring(7);
        // "Bearer eyJhbGciOiJIUzI1NiJ9..." → "eyJhbGciOiJIUzI1NiJ9..."
        // substring(7) removes first 7 characters = "Bearer "

        // STEP 4 — Validate the token
        if (!jwtUtil.isTokenValid(token)) {
            filterChain.doFilter(request, response);
            // Invalid/expired token → pass along unauthenticated
            // SecurityConfig will reject if endpoint requires auth → 401
            return;
        }

        // STEP 5 — Extract user info from token
        String userId = jwtUtil.extractUserId(token);
        String role   = jwtUtil.extractRole(token);
        // role = "BANK_ADMIN" or "BRANCH_OFFICER" etc.

        // STEP 6 — Create Spring Security authority from role
        String roleWithPrefix = "ROLE_" + role;
        // Spring Security requires roles to be prefixed with "ROLE_"
        // So "BANK_ADMIN" becomes "ROLE_BANK_ADMIN"
        // @PreAuthorize("hasRole('BANK_ADMIN')") checks for "ROLE_BANK_ADMIN"
        // Spring adds the prefix automatically when using hasRole()

        List<SimpleGrantedAuthority> authorities =
                List.of(new SimpleGrantedAuthority(roleWithPrefix));
        // SimpleGrantedAuthority wraps the role string
        // List because a user could have multiple authorities
        // In banking: one user has one role — so list of one

        // STEP 7 — Create authentication object
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(
                        userId,       // principal = who the user is
                        null,         // credentials = null (we don't need password here)
                        authorities   // what they're allowed to do
                );
        // UsernamePasswordAuthenticationToken = Spring Security's standard
        // way of representing an authenticated user

        authentication.setDetails(
                new WebAuthenticationDetailsSource().buildDetails(request));
        // Attaches request details (IP address etc.) to the authentication
        // Useful for audit logs later

        // STEP 8 — Register authentication in Spring Security context
        SecurityContextHolder.getContext().setAuthentication(authentication);
        // This is the critical step
        // SecurityContextHolder = thread-local storage for the current user
        // Once set, Spring Security knows who this user is for this request
        // @PreAuthorize checks this context when method is called

        log.debug("Authenticated userId={} role={} for {}",
                userId, role, request.getRequestURI());

        // STEP 9 — Continue to next filter / controller
        filterChain.doFilter(request, response);
    }
}