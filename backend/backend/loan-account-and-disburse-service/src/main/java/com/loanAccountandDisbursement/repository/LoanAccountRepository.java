package com.loanAccountandDisbursement.repository;

import com.loanAccountandDisbursement.entity.LoanAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LoanAccountRepository  extends JpaRepository<LoanAccount,Long> {
}
