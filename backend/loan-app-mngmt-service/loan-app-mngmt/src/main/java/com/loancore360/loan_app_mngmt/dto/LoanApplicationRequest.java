package com.loancore360.loan_app_mngmt.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.loancore360.loan_app_mngmt.constant.CustomerSegment;
import com.loancore360.loan_app_mngmt.constant.KYCStatus;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public record LoanApplicationRequest(

        @NotBlank
        String name,

        @NotNull
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
        LocalDate dob,

        @NotBlank
        String contactInfo,

        @NotNull
        CustomerSegment segment,

        @NotNull
        KYCStatus kycStatus,

        @NotNull
        Integer productId,

        @NotNull
        @Positive
        BigDecimal requestedAmount,

        @NotNull
        @Min(1)
        Integer tenureMonths
) {}