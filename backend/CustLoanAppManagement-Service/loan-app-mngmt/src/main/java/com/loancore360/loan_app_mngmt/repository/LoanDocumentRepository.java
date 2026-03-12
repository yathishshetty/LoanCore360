package com.loancore360.loan_app_mngmt.repository;

import com.loancore360.loan_app_mngmt.entity.LoanDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LoanDocumentRepository extends JpaRepository<LoanDocument, Long> {
}