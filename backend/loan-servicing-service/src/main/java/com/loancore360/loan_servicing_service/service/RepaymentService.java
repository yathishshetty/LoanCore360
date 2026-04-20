package com.loancore360.loan_servicing_service.service;

import com.loancore360.loan_servicing_service.dto.RepaymentRequest;
import com.loancore360.loan_servicing_service.dto.RepaymentResponse;
import com.loancore360.loan_servicing_service.dto.RepaymentStatusUpdateRequest;
import com.loancore360.loan_servicing_service.entity.Repayment;
import com.loancore360.loan_servicing_service.entity.RepaymentSchedule;
import com.loancore360.loan_servicing_service.enums.RepaymentComponent;
import com.loancore360.loan_servicing_service.enums.RepaymentStatus;
import com.loancore360.loan_servicing_service.enums.ScheduleStatus;
import com.loancore360.loan_servicing_service.exception.ResourceNotFoundException;
import com.loancore360.loan_servicing_service.repository.RepaymentRepository;
import com.loancore360.loan_servicing_service.repository.RepaymentScheduleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RepaymentService {

    private final RepaymentRepository repaymentRepository;
    private final RepaymentScheduleRepository scheduleRepository;

    /**
     * Records a repayment and, if the component covers a full installment,
     * marks the earliest DUE/OVERDUE schedule entry as PAID.
     */
    @Transactional
    public RepaymentResponse recordRepayment(RepaymentRequest request) {
        Repayment repayment = Repayment.builder()
                .loanAccountId(request.getLoanAccountId())
                .paidDate(request.getPaidDate())
                .amount(request.getAmount())
                .mode(request.getMode())
                .component(request.getComponent())
                .status(RepaymentStatus.SUCCESS)
//                .referenceNo(request.getReferenceNo())
//                .remarks(request.getRemarks())
                .build();

        Repayment saved = repaymentRepository.save(repayment);

        // Auto-mark the earliest unpaid schedule entry when a full EMI payment is received
        if (request.getComponent() == RepaymentComponent.PRINCIPAL
                || request.getComponent() == RepaymentComponent.INTEREST) {
            reconcileSchedule(request.getLoanAccountId(), request.getAmount());
        }

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<RepaymentResponse> getRepaymentsByLoan(Long loanAccountId) {
        return repaymentRepository
                .findByLoanAccountIdOrderByPaidDateDesc(loanAccountId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public RepaymentResponse getRepaymentById(Long repaymentId) {
        Repayment repayment = repaymentRepository.findById(repaymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Repayment not found with id: " + repaymentId));
        return toResponse(repayment);
    }

    @Transactional
    public RepaymentResponse updateStatus(Long repaymentId, RepaymentStatusUpdateRequest request) {
        Repayment repayment = repaymentRepository.findById(repaymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Repayment not found with id: " + repaymentId));
        repayment.setStatus(request.getStatus());
        return toResponse(repaymentRepository.save(repayment));
    }

    @Transactional(readOnly = true)
    public BigDecimal getTotalRepaidAmount(Long loanAccountId) {
        return repaymentRepository.sumSuccessfulRepaymentsByLoan(loanAccountId);
    }

    /**
     * Marks the earliest unpaid schedule row as PAID when the payment amount
     * covers its total due.
     */
    private void reconcileSchedule(Long loanAccountId, BigDecimal paidAmount) {
        List<RepaymentSchedule> unpaid = scheduleRepository
                .findByLoanAccountIdOrderByInstallmentNo(loanAccountId)
                .stream()
                .filter(s -> s.getStatus() == ScheduleStatus.DUE || s.getStatus() == ScheduleStatus.OVERDUE)
                .sorted(Comparator.comparing(RepaymentSchedule::getInstallmentNo))
                .toList();

        for (RepaymentSchedule schedule : unpaid) {
            if (paidAmount.compareTo(schedule.getTotalDue()) >= 0) {
                schedule.setStatus(ScheduleStatus.PAID);
                scheduleRepository.save(schedule);
                paidAmount = paidAmount.subtract(schedule.getTotalDue());
            } else {
                break;
            }
        }
    }

    private RepaymentResponse toResponse(Repayment repayment) {
        return RepaymentResponse.builder()
                .repaymentId(repayment.getRepaymentId())
                .loanAccountId(repayment.getLoanAccountId())
                .paidDate(repayment.getPaidDate())
                .amount(repayment.getAmount())
                .mode(repayment.getMode())
                .component(repayment.getComponent())
                .status(repayment.getStatus())
//                .referenceNo(repayment.getReferenceNo())
//                .remarks(repayment.getRemarks())
//                .createdAt(repayment.getCreatedAt())
//                .updatedAt(repayment.getUpdatedAt())
                .build();
    }
}
