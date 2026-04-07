package com.loancore360.loan_app_mngmt.entity;

import com.loancore360.loan_app_mngmt.constant.LoanApplicationStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LoanApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long applicationId;

    @ManyToOne
    @JoinColumn(name = "customer_id")
    private Customer customer;

    private Integer productId;

    private BigDecimal requestedAmount;

    private Integer tenureMonths;

    private LocalDateTime applicationDate;

    @Enumerated(EnumType.STRING)
    private LoanApplicationStatus loanApplicationStatus = LoanApplicationStatus.DRAFT;
}