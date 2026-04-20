package com.loancore360.analytics.entity;

import com.loancore360.analytics.enums.RepaymentStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "repayment_schedule")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RepaymentSchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "schedule_id")
    private Long scheduleId;

    @Column(name = "loan_account_id", nullable = false)
    private Long loanAccountId;

    @Column(name = "installment_no")
    private Integer installmentNo;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(name = "principal_due", precision = 18, scale = 2)
    private BigDecimal principalDue;

    @Column(name = "interest_due", precision = 18, scale = 2)
    private BigDecimal interestDue;

    @Column(name = "total_due", precision = 18, scale = 2)
    private BigDecimal totalDue;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private RepaymentStatus status;
}
