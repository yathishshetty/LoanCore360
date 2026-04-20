package com.loancore360.analytics.repository;

import com.loancore360.analytics.entity.InterestAccrual;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;

@Repository
public interface InterestAccrualRepository extends JpaRepository<InterestAccrual, Long> {

    @Query("SELECT COALESCE(SUM(ia.interestAmount), 0) FROM InterestAccrual ia WHERE ia.periodStart >= :from AND ia.periodEnd <= :to")
    BigDecimal sumAccruedInterestBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);
}
