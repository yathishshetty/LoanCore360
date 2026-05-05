package com.loanAccountandDisbursement.repository;

import com.loanAccountandDisbursement.entity.Disbursement;
import com.loanAccountandDisbursement.entity.LoanAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DisbursementRepository extends JpaRepository<Disbursement,Long> {
    List<Disbursement> findByLoanAccount(LoanAccount loanAccount);
}
