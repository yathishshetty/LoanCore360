package com.loancore360.m22.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record LoanApplicationResponse(
        Long applicationId,
        Long customerId,
        String customerName,
        String customerContact,
        Long productId,
        BigDecimal requestedAmount,
        Integer tenureMonths,
        LocalDateTime applicationDate,
        String status,
        String remarks,
        int documentCount,
        boolean awaitingCustomerResponse
) {}
