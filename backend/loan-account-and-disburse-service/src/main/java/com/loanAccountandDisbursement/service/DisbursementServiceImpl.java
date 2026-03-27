package com.loanAccountandDisbursement.service;

import com.loanAccountandDisbursement.dto.DisbursementDTO;
import com.loanAccountandDisbursement.entity.Disbursement;
import com.loanAccountandDisbursement.entity.DisbursementMode;
import com.loanAccountandDisbursement.entity.DisbursementStatus;
import com.loanAccountandDisbursement.entity.LoanAccount;
import com.loanAccountandDisbursement.exception.ResourceNotFoundException;
import com.loanAccountandDisbursement.repository.DisbursementRepository;
import com.loanAccountandDisbursement.repository.LoanAccountRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;


@Service
public class DisbursementServiceImpl implements DisbursementService {
    private final DisbursementRepository disbursementRepo;

    private final LoanAccountRepository loanRepo;

    public DisbursementServiceImpl(DisbursementRepository disbursementRepo,LoanAccountRepository loanRepo){
        this.disbursementRepo=disbursementRepo;
        this.loanRepo=loanRepo;
    }



    @Override
    public DisbursementDTO disburseLoan(
            DisbursementDTO dto) {

        LoanAccount loan =
                loanRepo.findById(dto.getLoanAccountId())
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Loan Account not found"));

        Disbursement dis = new Disbursement();

        dis.setLoanAccount(loan);
        dis.setAmount(dto.getAmount());
        dis.setDisbursementDate(LocalDate.now());

        dis.setMode(
                DisbursementMode.valueOf(
                        dto.getMode()));

        dis.setStatus(
                DisbursementStatus.POSTED);

        disbursementRepo.save(dis);

        return dto;
    }
}
