package com.loancore360.analytics.entity;

import com.loancore360.analytics.enums.PaymentComponent;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "repayment")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Repayment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "repayment_id")
    private Long repaymentId;

    @Column(name = "loan_account_id", nullable = false)
    private Long loanAccountId;

    @Column(name = "paid_date")
    private LocalDate paidDate;

    @Column(name = "amount", precision = 18, scale = 2)
    private BigDecimal amount;

    @Column(name = "mode")
    private String mode;

    @Enumerated(EnumType.STRING)
    @Column(name = "component", nullable = false)
    private PaymentComponent component;

    @Column(name = "status")
    private String status;
}
