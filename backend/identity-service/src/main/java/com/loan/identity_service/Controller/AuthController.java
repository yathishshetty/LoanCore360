package com.loan.identity_service.Controller;

import com.loan.identity_service.Service.AuditLogService;
import com.loan.identity_service.Service.UserService;
import com.loan.identity_service.dto.AuthResponse;
import com.loan.identity_service.dto.LoginRequest;
import com.loan.identity_service.dto.UserRegistrationRequest;
import com.loan.identity_service.dto.UserResponse;
import com.loan.identity_service.entity.User;
import com.loan.identity_service.exception.InvalidCredentialsException;
import com.loan.identity_service.exception.ResourceNotFoundException;
import com.loan.identity_service.repository.UserRepository;
import com.loan.identity_service.security.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final UserService userService;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public AuthController(UserService userService,
                          JwtService jwtService,
                          UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          AuditLogService auditLogService) {

        this.userService = userService;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    @PostMapping("/register")
    public UserResponse register(@Valid @RequestBody UserRegistrationRequest request) {
        return userService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest loginRequest, HttpServletRequest request) {
        User user = userRepository.findByUsername(loginRequest.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with username: " + loginRequest.getUsername()));

        if (passwordEncoder.matches(loginRequest.getPassword(), user.getPassword())) {
            String token = jwtService.generateToken(
                    user.getUsername(),
                    user.getUserId(),       // ← now passed
                    user.getRole().name()   // ← now passed
            );
            auditLogService.logLogin(user.getUserId(), user.getRole().name(), request);

            return new AuthResponse(token, user.getUsername(), user.getRole().name());
        }

        throw new InvalidCredentialsException("Password is incorrect");
    }

    // /auth/** is permitAll in SecurityConfig, so we manually extract the
    // userId/role from the bearer token to record who logged out. If no token
    // (or an invalid/expired one) is present, we still return 200 so the
    // client can clear its local session — we just don't write an audit row.
    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            try {
                Long userId = jwtService.extractUserId(token);
                String role = jwtService.extractRole(token);
                auditLogService.logLogout(userId, role, request);
            } catch (Exception ignored) {
                // expired / malformed token — proceed without audit entry
            }
        }
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

}
