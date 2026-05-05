package com.loancore360.analytics.repository;

import com.loancore360.analytics.entity.RepaymentSchedule;
import com.loancore360.analytics.enums.RepaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;

@Repository
public interface RepaymentScheduleRepository extends JpaRepository<RepaymentSchedule, Long> {

    @Query("SELECT COALESCE(SUM(rs.totalDue), 0) FROM RepaymentSchedule rs WHERE rs.dueDate BETWEEN :from AND :to")
    BigDecimal sumTotalDueBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);

    long countByStatus(RepaymentStatus status);
}
