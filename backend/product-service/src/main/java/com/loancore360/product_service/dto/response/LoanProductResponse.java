package com.loancore360.product_service.dto.response;

import com.loancore360.product_service.enums.InterestMethod;
import com.loancore360.product_service.enums.Category;
import com.loancore360.product_service.enums.ProductStatus;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Builder
public class LoanProductResponse {
    private Long            productId;
    private String          name;
    private Category        category;
    private BigDecimal      minAmount;
    private BigDecimal      maxAmount;
    private Integer         minTenure;
    private Integer         maxTenure;
    private InterestMethod  interestMethod;
    private ProductStatus status;

    // Only populated by GET /{id}/full
    private List<InterestRuleResponse> interestRules;
    private List<ChargeRuleResponse>   chargeRules;
}
