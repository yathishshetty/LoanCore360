package com.loanAccountandDisbursement.dto;



import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
public class DisbursementDTO {
    private Long loanAccountId;
    private BigDecimal amount;
    private String mode;
}
