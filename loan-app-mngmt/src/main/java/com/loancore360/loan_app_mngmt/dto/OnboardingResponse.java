package com.loancore360.loan_app_mngmt.dto;

import com.loancore360.loan_app_mngmt.constant.ApplicationStatus;
import java.time.LocalDateTime;

public record OnboardingResponse(
        Long customerId,
        Long applicationId,
        String message,
        ApplicationStatus status,
        LocalDateTime timestamp
) {}