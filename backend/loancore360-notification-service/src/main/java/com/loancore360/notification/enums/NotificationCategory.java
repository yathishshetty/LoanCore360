package com.loancore360.notification.enums;

/**
 * Notification category aligned with LoanCore360 module events.
 *
 * <ul>
 *   <li>{@link #EMI_DUE}          – EMI due-date reminder (Module 2.6)</li>
 *   <li>{@link #EMI_OVERDUE}      – EMI past due / delinquency alert (Module 2.7)</li>
 *   <li>{@link #LOAN_APPROVAL}    – Loan application approved (Module 2.4)</li>
 *   <li>{@link #LOAN_REJECTION}   – Loan application rejected (Module 2.4)</li>
 *   <li>{@link #DISBURSEMENT}     – Loan amount disbursed (Module 2.5)</li>
 *   <li>{@link #COLLECTION}       – Collection action triggered (Module 2.7)</li>
 *   <li>{@link #DELINQUENCY}      – Account moved to delinquency bucket (Module 2.7)</li>
 *   <li>{@link #NPA}              – Account classified as NPA (Module 2.7)</li>
 *   <li>{@link #SYSTEM}           – Internal system / admin notifications</li>
 * </ul>
 */
public enum NotificationCategory {
    EMI_DUE,
    EMI_OVERDUE,
    LOAN_APPROVAL,
    LOAN_REJECTION,
    DISBURSEMENT,
    COLLECTION,
    DELINQUENCY,
    NPA,
    SYSTEM
}
