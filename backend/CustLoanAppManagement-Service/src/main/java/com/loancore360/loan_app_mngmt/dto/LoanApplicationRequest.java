package com.loancore360.loan_app_mngmt.dto;

import com.loancore360.loan_app_mngmt.constant.CustomerSegment;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record LoanApplicationRequest(
        // Customer Details
        @NotBlank(message = "Customer name is required")
        String name,

        @NotNull(message = "Date of birth is required")
        LocalDate dob,

        @NotBlank(message = "Contact info (email/phone) is required")
        String contactInfo,

        @NotNull(message = "Customer segment is required")
        CustomerSegment segment,

        // Loan Details
        @NotNull(message = "Product ID is required")
        Integer productId,

        @Positive(message = "Amount must be greater than zero")
        BigDecimal requestedAmount,

        @Min(value = 1, message = "Tenure must be at least 1 month")
        Integer tenureMonths
) {}