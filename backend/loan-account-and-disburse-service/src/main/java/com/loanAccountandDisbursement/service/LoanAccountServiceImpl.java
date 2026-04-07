package com.loanAccountandDisbursement.service;

import com.loanAccountandDisbursement.dto.DisbursementDTO;
import com.loanAccountandDisbursement.dto.LoanAccountDTO;
import com.loanAccountandDisbursement.entity.*;
import com.loanAccountandDisbursement.exception.ResourceNotFoundException;
import com.loanAccountandDisbursement.repository.DisbursementRepository;
import com.loanAccountandDisbursement.repository.LoanAccountRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
public class LoanAccountServiceImpl
        implements LoanAccountService {

    private final LoanAccountRepository loanRepo;

    public LoanAccountServiceImpl(
            LoanAccountRepository loanRepo) {

        this.loanRepo = loanRepo;
    }

    @Override
    public LoanAccount createLoanAccount(
            LoanAccountDTO dto) {

        LoanAccount loan = new LoanAccount();

        loan.setApplicationId(dto.getApplicationId());
        loan.setLoanNumber(dto.getLoanNumber());
        loan.setSanctionedAmount(dto.getSanctionedAmount());
        loan.setInterestRate(dto.getInterestRate());
        loan.setTenureMonths(dto.getTenureMonths());
        loan.setEmiAmount(dto.getEmiAmount());
        loan.setStatus(LoanStatus.ACTIVE);
        loan.setStartDate(LocalDate.now());

        return loanRepo.save(loan);
    }



    @Override
    public LoanAccount getLoanAccount(Long id) {

        return loanRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Loan not found"));

    }
}
