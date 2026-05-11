package com.loanAccountandDisbursement.service;

import com.loanAccountandDisbursement.dto.DisbursementDTO;

public interface DisbursementService {
    DisbursementDTO disburseLoan(DisbursementDTO dto);
    void closeDisbursement(Long disbursementId);
    void closeDisbursementByLoanAccount(Long loanAccountId);
}
