package com.loancore360.loan_servicing_service.repository;

import com.loancore360.loan_servicing_service.entity.RepaymentSchedule;
import com.loancore360.loan_servicing_service.enums.ScheduleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface RepaymentScheduleRepository extends JpaRepository<RepaymentSchedule, Long> {

    List<RepaymentSchedule> findByLoanAccountIdOrderByInstallmentNo(Long loanAccountId);

    List<RepaymentSchedule> findByLoanAccountIdAndStatus(Long loanAccountId, ScheduleStatus status);

    List<RepaymentSchedule> findByStatusAndDueDateBefore(ScheduleStatus status, LocalDate date);

    boolean existsByLoanAccountId(Long loanAccountId);

    void deleteByLoanAccountId(Long loanAccountId);
}
