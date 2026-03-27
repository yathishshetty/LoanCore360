package com.loan.identity_service.entity;


import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name="audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long auditId;

    private Long userId;
    private String action;
    private String resource;
    private LocalDateTime timestamp;
    private String metadata;

    public AuditLog(){}

    public AuditLog(Long auditId, Long userId, String action, String resource, LocalDateTime timestamp, String metadata) {
        this.auditId = auditId;
        this.userId = userId;
        this.action = action;
        this.resource = resource;
        this.timestamp = timestamp;
        this.metadata = metadata;
    }

    public String getMetadata() {
        return metadata;
    }

    public void setMetadata(String metadata) {
        this.metadata = metadata;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public String getResource() {
        return resource;
    }

    public void setResource(String resource) {
        this.resource = resource;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Long getAuditId() {
        return auditId;
    }

    public void setAuditId(Long auditId) {
        this.auditId = auditId;
    }
}
