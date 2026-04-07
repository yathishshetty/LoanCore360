package com.loan.identity_service.Controller;

import com.loan.identity_service.Service.AuditLogService;
import com.loan.identity_service.Service.UserService;
import com.loan.identity_service.dto.AuthResponse;
import com.loan.identity_service.dto.UserRegistrationRequest;
import com.loan.identity_service.dto.UserResponse;
import com.loan.identity_service.entity.User;
import com.loan.identity_service.repository.UserRepository;
import com.loan.identity_service.security.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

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
    public UserResponse register(@RequestBody UserRegistrationRequest request) {
        return userService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@RequestBody UserRegistrationRequest loginRequest, HttpServletRequest request) {
        User user = userRepository.findByUsername(loginRequest.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (passwordEncoder.matches(loginRequest.getPassword(), user.getPassword())) {
            String token = jwtService.generateToken(
                    user.getUsername(),
                    user.getRole().name()   // e.g. "ADMIN", "APPROVER", "OPERATIONS"
            );
            auditLogService.logAction(user.getUserId(), "LOGIN",request);

            return new AuthResponse(token, user.getUsername(), user.getRole().name());
        }

        throw new RuntimeException("Invalid credentials");
    }

}
