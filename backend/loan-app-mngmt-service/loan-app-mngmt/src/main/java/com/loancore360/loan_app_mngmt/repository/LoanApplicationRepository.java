package com.loancore360.loan_app_mngmt.repository;

import com.loancore360.loan_app_mngmt.entity.LoanApplication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LoanApplicationRepository extends JpaRepository<LoanApplication, Long> {

    List<LoanApplication> findByCustomerCustomerId(Long customerId);

}