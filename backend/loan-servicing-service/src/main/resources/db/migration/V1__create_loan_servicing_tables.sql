-- ============================================================
-- Module 4.6: Loan Servicing – Interest Accrual & Repayments
-- ============================================================

CREATE TABLE IF NOT EXISTS repayment_schedule (
    schedule_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    loan_account_id   BIGINT         NOT NULL,
    installment_no    INT            NOT NULL,
    due_date          DATE           NOT NULL,
    principal_due     DECIMAL(19, 4) NOT NULL,
    interest_due      DECIMAL(19, 4) NOT NULL,
    total_due         DECIMAL(19, 4) NOT NULL,
    status            VARCHAR(20)    NOT NULL DEFAULT 'DUE',
    created_at        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT chk_schedule_status CHECK (status IN ('DUE', 'PAID', 'OVERDUE')),
    INDEX idx_repayment_schedule_loan (loan_account_id),
    INDEX idx_repayment_schedule_due_date (due_date),
    INDEX idx_repayment_schedule_status (status)
);

CREATE TABLE IF NOT EXISTS repayment (
    repayment_id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    loan_account_id   BIGINT         NOT NULL,
    paid_date         DATE           NOT NULL,
    amount            DECIMAL(19, 4) NOT NULL,
    mode              VARCHAR(20)    NOT NULL,
    component         VARCHAR(20)    NOT NULL,
    status            VARCHAR(20)    NOT NULL DEFAULT 'PENDING',
    reference_no      VARCHAR(100),
    remarks           VARCHAR(500),
    created_at        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT chk_repayment_mode      CHECK (mode      IN ('CASH', 'NEFT', 'RTGS', 'UPI', 'CHEQUE')),
    CONSTRAINT chk_repayment_component CHECK (component IN ('PRINCIPAL', 'INTEREST', 'CHARGES')),
    CONSTRAINT chk_repayment_status    CHECK (status    IN ('PENDING', 'SUCCESS', 'FAILED')),
    INDEX idx_repayment_loan (loan_account_id),
    INDEX idx_repayment_paid_date (paid_date),
    INDEX idx_repayment_status (status)
);

CREATE TABLE IF NOT EXISTS interest_accrual (
    accrual_id        BIGINT AUTO_INCREMENT PRIMARY KEY,
    loan_account_id   BIGINT         NOT NULL,
    period_start      DATE           NOT NULL,
    period_end        DATE           NOT NULL,
    interest_amount   DECIMAL(19, 4) NOT NULL,
    posted_date       DATE           NOT NULL,
    created_at        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_accrual_loan (loan_account_id),
    INDEX idx_accrual_period (period_start, period_end),
    INDEX idx_accrual_posted_date (posted_date)
);
