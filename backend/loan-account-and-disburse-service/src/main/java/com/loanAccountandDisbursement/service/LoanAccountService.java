package com.loanAccountandDisbursement.service;

import com.loanAccountandDisbursement.dto.LoanAccountDTO;
import com.loanAccountandDisbursement.entity.LoanAccount;

public interface LoanAccountService {
    LoanAccount createLoanAccount(LoanAccountDTO dto);
    LoanAccount getLoanAccount(Long id);
    LoanAccount updateStatus(Long id, String status); // ← Chain 5 & 7
}