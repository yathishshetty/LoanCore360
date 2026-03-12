package com.loancore360.product_service.entity;


import com.loancore360.product_service.enums.Category;
import com.loancore360.product_service.enums.InterestMethod;

import com.loancore360.product_service.enums.ProductStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;


@Entity
@Table(name="LoanProduct")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoanProduct {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer productID;

    private String name;

    @Enumerated(EnumType.STRING)
    private Category category;

    private BigDecimal minAmount;

    private BigDecimal maxAmount;

    private Integer minTenure;

    private Integer maxTenure;

    @Enumerated(EnumType.STRING)
    private InterestMethod interestMethod;

    @Enumerated(EnumType.STRING)
    private ProductStatus status;

}
