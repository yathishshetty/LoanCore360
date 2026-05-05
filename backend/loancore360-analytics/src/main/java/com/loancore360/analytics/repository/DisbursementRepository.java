package com.loancore360.analytics.repository;

import com.loancore360.analytics.entity.Disbursement;
import com.loancore360.analytics.enums.DisbursementStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface DisbursementRepository extends JpaRepository<Disbursement, Long> {

    List<Disbursement> findByDisbursementDateBetween(LocalDate from, LocalDate to);

    @Query("SELECT COALESCE(SUM(d.amount), 0) FROM Disbursement d WHERE d.disbursementDate BETWEEN :from AND :to AND d.status = com.loancore360.analytics.enums.DisbursementStatus.POSTED")
    BigDecimal sumPostedAmountBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);

    long countByDisbursementDateBetweenAndStatus(LocalDate from, LocalDate to, DisbursementStatus status);

    @Query("SELECT d.mode, SUM(d.amount) FROM Disbursement d WHERE d.disbursementDate BETWEEN :from AND :to AND d.status = com.loancore360.analytics.enums.DisbursementStatus.POSTED GROUP BY d.mode")
    List<Object[]> sumAmountGroupByMode(@Param("from") LocalDate from, @Param("to") LocalDate to);
}
