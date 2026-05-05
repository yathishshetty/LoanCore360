package com.loanAccountandDisbursement.repository;

import com.loanAccountandDisbursement.entity.Disbursement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DisbursementRepository extends JpaRepository<Disbursement,Long> {
}
