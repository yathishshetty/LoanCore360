package com.loan.identity_service.dto;

import com.loan.identity_service.entity.Role;
import lombok.Data;

@Data
public class UserRegistrationRequest {
    private String username;
    private String email;
    private String password;
    private String phone;
    private Role role;
}
