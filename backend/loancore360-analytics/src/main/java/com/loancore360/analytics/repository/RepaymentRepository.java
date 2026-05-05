package com.loancore360.analytics.repository;

import com.loancore360.analytics.entity.Repayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;

@Repository
public interface RepaymentRepository extends JpaRepository<Repayment, Long> {

    @Query("SELECT COALESCE(SUM(r.amount), 0) FROM Repayment r WHERE r.paidDate BETWEEN :from AND :to AND r.status = 'COMPLETED'")
    BigDecimal sumCollectedBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);
}
