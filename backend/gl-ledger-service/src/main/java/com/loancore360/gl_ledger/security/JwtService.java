package com.loancore360.gl_ledger.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.Key;

// This service ONLY validates tokens — it never creates them.
// Token creation is done by identity-service only.
// All other services just validate.
@Service
public class JwtService {

    // @Value injects from application.properties: jwt.secret=...
    // Must match the secret in identity-service exactly
    @Value("${jwt.secret}")
    private String secret;

    private Key getSigningKey() {
        // Convert secret string to a cryptographic key
        // HMAC-SHA = Hash-based Message Authentication Code with SHA algorithm
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    // Extract username (subject) from token
    public String extractUsername(String token) {
        return parseClaims(token).getSubject();
    }

    // Extract role from token claims
    // Identity-service embeds role when generating: .claim("role", role)
    public String extractRole(String token) {
        return parseClaims(token).get("role", String.class);
    }

    // Parse and verify token signature — throws exception if invalid/expired
    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith((SecretKey) getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}