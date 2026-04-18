package com.loancore360.product_service.entity;

import com.loancore360.product_service.enums.ChargeType;
import com.loancore360.product_service.enums.ChargeMode;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "ChargeRule",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_chargerule_product_type_active",
                columnNames = {"ProductID", "ChargeType", "IsDeleted"}))
// CHANGED: constraint name updated + IsDeleted added to columns
// WHY: Without IsDeleted in constraint, soft-deleted rows block
// re-adding the same charge type for the same product

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChargeRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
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

    @Enumerated(EnumType.STRING)
    @Column(name = "Mode", nullable = false, length = 20)
    private ChargeMode mode;

    // ---- NEW FIELDS ----

    @Column(name = "IsDeleted", nullable = false)
    @Builder.Default
    private Boolean isDeleted = false;
    // Soft delete flag — false by default on creation

    @Column(name = "DeletedAt")
    private LocalDateTime deletedAt;
    // null = not deleted. Populated when soft delete happens.
}