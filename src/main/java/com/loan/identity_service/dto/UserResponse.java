package com.loan.identity_service.dto;

import com.loan.identity_service.entity.Role;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class UserResponse {
    private Long userId;
    private String username;
    private String email;
    private Role role;
}