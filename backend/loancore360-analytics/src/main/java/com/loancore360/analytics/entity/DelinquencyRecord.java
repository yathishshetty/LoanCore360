package com.loancore360.analytics.entity;

import com.loancore360.analytics.enums.DelinquencyBucket;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "delinquency_record")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DelinquencyRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "delinquency_id")
    private Long delinquencyId;

    @Column(name = "loan_account_id", nullable = false)
    private Long loanAccountId;

    @Column(name = "days_past_due")
    private Integer daysPastDue;

    @Enumerated(EnumType.STRING)
    @Column(name = "bucket", nullable = false)
    private DelinquencyBucket bucket;

    @Column(name = "status")
    private String status;
}
