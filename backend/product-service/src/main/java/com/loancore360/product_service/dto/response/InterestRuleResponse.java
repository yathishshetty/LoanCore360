package com.loancore360.product_service.dto.response;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;


@Getter
@Builder
public class InterestRuleResponse {
    private Long       ruleId;
    private Long       productId;
    private BigDecimal rate;
    private LocalDate  effectiveFrom;
    private LocalDate  effectiveTo;
    private boolean    currentlyActive;   // computed: effectiveTo is null or not yet past
}
