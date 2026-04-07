package com.loancore360.product_service.repository;

import com.loancore360.product_service.entity.AuditLog;
import com.loancore360.product_service.enums.AuditAction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    List<AuditLog> findByEntityTypeAndEntityIdOrderByChangedAtDesc(
            String entityType, Long entityId);
    // WHY: Fetch full history of a specific record
    // e.g., "give me all changes ever made to LoanProduct ID=5"
    // OrderByChangedAtDesc = newest change first
    // Used by admin audit screens

    List<AuditLog> findByEntityTypeAndEntityIdAndAction(
            String entityType, Long entityId, AuditAction action);
    // WHY: Fetch specific action history
    // e.g., "give me all UPDATE operations on InterestRule ID=3"
    // Useful for investigating specific types of changes

    List<AuditLog> findByChangedByOrderByChangedAtDesc(String changedBy);
    // WHY: Fetch everything a specific user did
    // e.g., "show me all changes made by admin_user_01"
    // Critical for investigating suspicious activity
}