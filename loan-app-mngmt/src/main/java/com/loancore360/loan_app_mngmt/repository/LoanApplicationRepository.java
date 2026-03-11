package com.loancore360.loan_app_mngmt.repository;

import com.loancore360.loan_app_mngmt.entity.LoanApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface LoanApplicationRepository extends JpaRepository<LoanApplication, Long> {
    // Find all applications for a specific customer
    List<LoanApplication> findByCustomerCustomerId(Long customerId);
}