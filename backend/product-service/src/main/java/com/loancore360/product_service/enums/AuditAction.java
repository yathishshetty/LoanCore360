package com.loancore360.product_service.enums;

public enum AuditAction {

    CREATE,
    // WHO created this record and WHEN

    UPDATE,
    // WHO changed this record, WHEN, what was OLD value, what is NEW value

    DELETE
    // WHO soft-deleted this record and WHEN
}