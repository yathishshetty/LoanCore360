package com.loancore360.product_service.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;

@Component
@Slf4j
public class JwtUtil {

    @Value("${jwt.secret}")
    private String secretKey;
    // Reads jwt.secret from application.properties
    // Must match the key IAM service used to sign the token

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
        // Converts the string secret into a cryptographic key
        // Keys.hmacShaKeyFor — creates HMAC-SHA key from bytes
        // This is the same algorithm IAM uses to sign
    }

    public Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                // tells JJWT which key to use for signature verification
                .build()
                .parseSignedClaims(token)
                // parses the token AND verifies signature in one step
                // if signature is invalid → SignatureException thrown
                // if token is expired → ExpiredJwtException thrown
                .getPayload();
        // getPayload() returns the Claims object
        // Claims = the JSON object inside the token
        // e.g. {userId: "123", role: "BANK_ADMIN", exp: 1712000000}
    }

    public String extractUserId(String token) {
        return extractAllClaims(token).getSubject();
        // "subject" is the standard JWT field for user identity
        // IAM service sets this to the userId when creating the token
    }

    public String extractRole(String token) {
        return extractAllClaims(token).get("role", String.class);
        // "role" is a custom claim IAM adds to the token
        // e.g. "BANK_ADMIN", "BRANCH_OFFICER", "CREDIT_APPROVER"
        // get("role", String.class) — extract custom claim by name
    }

    public boolean isTokenValid(String token) {
        try {
            extractAllClaims(token);
            // if this succeeds without exception → token is valid
            return true;
        } catch (ExpiredJwtException e) {
            log.warn("JWT token is expired: {}", e.getMessage());
            return false;
            // Token was valid but past expiry time → reject
        } catch (SignatureException e) {
            log.warn("JWT signature invalid: {}", e.getMessage());
            return false;
            // Token was tampered with → reject
        } catch (MalformedJwtException e) {
            log.warn("JWT token is malformed: {}", e.getMessage());
            return false;
            // Not even a valid JWT format → reject
        } catch (Exception e) {
            log.warn("JWT validation failed: {}", e.getMessage());
            return false;
            // Any other problem → reject
        }
    }
}