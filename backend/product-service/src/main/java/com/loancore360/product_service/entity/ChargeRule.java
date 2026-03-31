package com.loancore360.product_service.entity;

import com.loancore360.product_service.enums.ChargeType;
import com.loancore360.product_service.enums.ChargeMode;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "ChargeRule",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_chargerule_product_type",
                columnNames = {"ProductID", "ChargeType"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChargeRule {

    @Id
    @GeneratedValue(strategy=GenerationType.IDENTITY)
    @Column(name = "ChargeID")
    private Long chargeId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ProductID", nullable = false)
    private LoanProduct loanProduct;

    @Enumerated(EnumType.STRING)
    @Column(name = "ChargeType", nullable = false, length = 20)
    private ChargeType chargeType;


    @Column(name = "Amount", nullable = false, precision = 18, scale = 2)
    private BigDecimal amount;


    /**
     * ChargeModeConverter (autoApply=true) handles DB ↔ Java mapping automatically.
     * DB: 'Flat' | 'Floating Rate' | 'Percent'
     * Java: ChargeMode.Flat | ChargeMode.FloatingRate | ChargeMode.Percent
     */

    @Enumerated(EnumType.STRING)
    @Column(name = "Mode", nullable = false, length = 20)
    private ChargeMode mode;

}
