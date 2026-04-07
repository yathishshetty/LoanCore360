package com.loancore360.product_service.dto.response;

import com.loancore360.product_service.enums.ChargeMode;
import com.loancore360.product_service.enums.ChargeType;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@Builder
public class ChargeRuleResponse {
    private Long       chargeId;
    private Long       productId;
    private ChargeType chargeType;
    private BigDecimal amount;
    private ChargeMode mode;
    /** Human-readable label, e.g. "Floating Rate" instead of enum name "FloatingRate" */
    private String     modeLabel;
}
