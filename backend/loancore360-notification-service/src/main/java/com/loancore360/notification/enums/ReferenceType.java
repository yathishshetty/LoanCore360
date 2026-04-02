package com.loancore360.notification.enums;

/**
 * The domain entity that this notification refers to.
 * Used for deep-linking from the notification to the originating record
 * across modules.
 */
public enum ReferenceType {
    LOAN_APPLICATION,    // Module 2.2
    LOAN_ACCOUNT,        // Module 2.5
    REPAYMENT_SCHEDULE,  // Module 2.6
    REPAYMENT,           // Module 2.6
    DISBURSEMENT,        // Module 2.5
    DELINQUENCY_RECORD,  // Module 2.7
    COLLECTION_ACTION,   // Module 2.7
    SYSTEM               // No specific reference
}
