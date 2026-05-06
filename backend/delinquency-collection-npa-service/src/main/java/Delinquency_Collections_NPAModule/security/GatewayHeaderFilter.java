package Delinquency_Collections_NPAModule.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class GatewayHeaderFilter extends OncePerRequestFilter {

    // ── ThreadLocal stores raw JWT for outgoing Feign calls ───────────────────
    private static final ThreadLocal<String> CURRENT_TOKEN = new ThreadLocal<>();

    public static String getCurrentToken() {
        return CURRENT_TOKEN.get();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain)
            throws ServletException, IOException {

        String userId   = request.getHeader("X-User-Id");
        String role     = request.getHeader("X-Role");
        String username = request.getHeader("X-Username");

        if (userId != null && role != null) {
            // ── Gateway path — X-Role headers set by gateway ──────────────
            UsernamePasswordAuthenticationToken auth =
                    new UsernamePasswordAuthenticationToken(
                            username, null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + role))
                    );
            SecurityContextHolder.getContext().setAuthentication(auth);
            request.setAttribute("userId", Long.parseLong(userId));
            request.setAttribute("role", role);
            request.setAttribute("username", username);

            // Store raw JWT for outgoing Feign calls
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                CURRENT_TOKEN.set(authHeader.substring(7));
            }
        }

        try {
            chain.doFilter(request, response);
        } finally {
            // Always clear ThreadLocal to prevent memory leaks
            CURRENT_TOKEN.remove();
        }
    }
}