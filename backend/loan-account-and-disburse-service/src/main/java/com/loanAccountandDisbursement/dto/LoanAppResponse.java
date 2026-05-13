package com.loanAccountandDisbursement.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class LoanAppResponse {
    private Long applicationId;
    private String status;
    private Long productId;
    private BigDecimal requestedAmount;
    private Integer tenureMonths;
    private String customerName;
}