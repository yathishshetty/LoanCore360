package com.loancore360.product_service.audit;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.loancore360.product_service.entity.AuditLog;
import com.loancore360.product_service.enums.AuditAction;
import com.loancore360.product_service.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    private final ObjectMapper objectMapper = new ObjectMapper()
            .registerModule(new JavaTimeModule());
    // WHY ObjectMapper: converts Java objects to JSON strings
    // registerModule(JavaTimeModule) tells Jackson how to
    // serialize LocalDate and LocalDateTime — without this it crashes
    // We store old/new values as JSON text in AuditLog.OldValue and NewValue

    // ─────────────────────────────────────────────────────
    // Called when a new record is CREATED
    // ─────────────────────────────────────────────────────
    public void logCreate(String entityType, Long entityId, Object newEntity) {
        // entityType  → "LoanProduct", "InterestRule", "ChargeRule"
        // entityId    → the auto-generated ID of the new record
        // newEntity   → the full Java object just saved to DB

        AuditLog log = AuditLog.builder()
                .entityType(entityType)
                .entityId(entityId)
                .action(AuditAction.CREATE)
                .oldValue(null)
                // null because nothing existed before creation
                .newValue(toJson(newEntity))
                // full snapshot of what was created
                .changedBy(AuditContext.getCurrentUser())
                // "DUMMY_ADMIN" now, real user later
                .changedAt(LocalDateTime.now())
                .build();

        auditLogRepository.save(log);
    }

    // ─────────────────────────────────────────────────────
    // Called when an existing record is UPDATED
    // ─────────────────────────────────────────────────────
    public void logUpdate(String entityType, Long entityId,
                          Object oldEntity, Object newEntity) {
        // oldEntity → snapshot of the record BEFORE changes
        //             captured BEFORE calling save()
        // newEntity → snapshot of the record AFTER changes
        //             captured AFTER calling save()

        AuditLog log = AuditLog.builder()
                .entityType(entityType)
                .entityId(entityId)
                .action(AuditAction.UPDATE)
                .oldValue(toJson(oldEntity))
                // what it looked like before
                .newValue(toJson(newEntity))
                // what it looks like now
                .changedBy(AuditContext.getCurrentUser())
                .changedAt(LocalDateTime.now())
                .build();

        auditLogRepository.save(log);
    }

    // ─────────────────────────────────────────────────────
    // Called when a record is SOFT DELETED
    // ─────────────────────────────────────────────────────
    public void logDelete(String entityType, Long entityId,
                          Object deletedEntity, String remarks) {
        // deletedEntity → snapshot of record at time of deletion
        // remarks       → reason for deletion (optional context)

        AuditLog log = AuditLog.builder()
                .entityType(entityType)
                .entityId(entityId)
                .action(AuditAction.DELETE)
                .oldValue(toJson(deletedEntity))
                // full snapshot of what was deleted — critical for audit
                .newValue(null)
                // null because after deletion nothing "new" exists
                .changedBy(AuditContext.getCurrentUser())
                .changedAt(LocalDateTime.now())
                .remarks(remarks)
                // e.g. "Soft deleted — product INACTIVE before deletion"
                .build();

        auditLogRepository.save(log);
    }

    // ─────────────────────────────────────────────────────
    // Helper — converts any Java object to JSON string
    // ─────────────────────────────────────────────────────
    private String toJson(Object obj) {
        if (obj == null) return null;
        try {
            return objectMapper.writeValueAsString(obj);
            // LoanProduct → {"productId":1,"name":"Home Loan","status":"ACTIVE",...}
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize object for audit log: {}", e.getMessage());
            return "{\"error\":\"serialization failed\"}";
            // WHY fallback: audit logging must NEVER crash the main operation
            // If JSON conversion fails, store an error marker but continue
            // The business operation is more important than the audit log
        }
    }
}