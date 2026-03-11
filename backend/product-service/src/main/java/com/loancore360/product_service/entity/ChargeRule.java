package com.loancore360.product_service.entity;

import com.loancore360.product_service.enums.ChargeType;
import com.loancore360.product_service.enums.ChargeMode;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;




@Entity
@Table(name="ChargeRule")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChargeRule {

    @Id
    @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Integer chargeId;

    @ManyToOne
    @JoinColumn(name="ProductID")
    private LoanProduct loanProduct;

    @Enumerated(EnumType.STRING)
    private ChargeType chargeType;

    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    private ChargeMode mode;

}
