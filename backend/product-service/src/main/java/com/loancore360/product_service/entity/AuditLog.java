package com.loancore360.product_service.entity;

import com.loancore360.product_service.enums.AuditAction;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "AuditLog")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "AuditID")
    private Long auditId;
    // Auto-generated primary key for every audit entry

    @Column(name = "EntityType", nullable = false, length = 50)
    private String entityType;
    // WHAT was changed — "LoanProduct", "InterestRule", "ChargeRule"
    // Tells audit teams which table was affected

    @Column(name = "EntityId", nullable = false)
    private Long entityId;
    // WHICH specific record was changed
    // e.g., ProductID=5, RuleID=12, ChargeID=3
    // Together with EntityType, uniquely identifies the changed record

    @Enumerated(EnumType.STRING)
    @Column(name = "Action", nullable = false, length = 20)
    private AuditAction action;
    // WHAT happened — CREATE, UPDATE, DELETE

    @Column(name = "OldValue", columnDefinition = "TEXT")
    private String oldValue;
    // WHAT the record looked like BEFORE the change
    // Stored as JSON string — e.g., {"name":"Home Loan","status":"ACTIVE"}
    // null for CREATE — nothing existed before
    // TEXT type — no length limit, can store full record snapshot

    @Column(name = "NewValue", columnDefinition = "TEXT")
    private String newValue;
    // WHAT the record looks like AFTER the change
    // Stored as JSON string
    // null for DELETE — nothing exists after
    // For UPDATE — shows exactly what changed

    @Column(name = "ChangedBy", nullable = false, length = 100)
    private String changedBy;
    // WHO made this change
    // Currently "DUMMY_ADMIN" — later replaced with real username from JWT

    @Column(name = "ChangedAt", nullable = false)
    private LocalDateTime changedAt;
    // WHEN the change happened — exact timestamp
    // Critical for regulatory compliance and investigations

    @Column(name = "Remarks", length = 500)
    private String remarks;
    // OPTIONAL: Any additional context about the change
    // e.g., "Soft deleted — no active loan applications"
    // e.g., "Rate changed due to RBI circular 2026/04"
}