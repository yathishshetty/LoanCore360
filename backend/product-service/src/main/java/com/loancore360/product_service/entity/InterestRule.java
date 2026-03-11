package com.loancore360.product_service.entity;


import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name="InterestRule")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InterestRule {

    @Id
    @GeneratedValue(strategy =GenerationType.IDENTITY)
    private Integer ruleId;

    @ManyToOne
    @JoinColumn(name="ProductID")
    private LoanProduct loanProduct;

    private BigDecimal Rate;

    private LocalDate EffectiveFrom;

    private LocalDate EffectiveTo;



}
