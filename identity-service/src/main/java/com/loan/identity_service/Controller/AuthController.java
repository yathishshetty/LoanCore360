package com.loan.identity_service.Controller;

import com.loan.identity_service.Service.AuditLogService;
import com.loan.identity_service.Service.UserService;
import com.loan.identity_service.entity.User;
import com.loan.identity_service.repository.UserRepository;
import com.loan.identity_service.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;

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
    public User register(@RequestBody User user){

//        auditLogService.logAction(user.getUserId(),"REGISTERED");

        return userService.register(user);
    }


    @GetMapping("/test")
    public String test(){
        return "API working";
    }

    @PostMapping("/login")
    public String login(@RequestBody User request){

        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow();

        if(passwordEncoder.matches(request.getPassword(),user.getPassword())){

            auditLogService.logAction(user.getUserId(),"LOGIN");

            return jwtService.generateToken(user.getUsername());
        }

        throw new RuntimeException("Invalid credentials");
    }

}
