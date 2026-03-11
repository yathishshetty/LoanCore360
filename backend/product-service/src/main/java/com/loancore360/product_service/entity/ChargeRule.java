package com.loancore360.product_service.entity;

import com.loancore360.product_service.enums.ChargeType;
import com.loancore360.product_service.enums.Mode;
import jakarta.persistence.*;

import java.math.BigDecimal;


public class ChargeRule {

    private Integer chargeId;

    @ManyToOne
    @JoinColumn(name="ProductID")
    private LoanProduct loanProduct;

    @Enumerated(EnumType.STRING)
    private ChargeType chargeType;

    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    private Mode mode;

}
