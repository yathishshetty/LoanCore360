package com.loancore360.loan_servicing_service.service;

import com.loancore360.loan_servicing_service.client.GlLedgerClient;
import com.loancore360.loan_servicing_service.client.LoanAccountClient;
import com.loancore360.loan_servicing_service.client.NotificationClient;
import com.loancore360.loan_servicing_service.dto.*;
import com.loancore360.loan_servicing_service.entity.Repayment;
import com.loancore360.loan_servicing_service.entity.RepaymentSchedule;
import com.loancore360.loan_servicing_service.enums.RepaymentComponent;
import com.loancore360.loan_servicing_service.enums.RepaymentStatus;
import com.loancore360.loan_servicing_service.enums.ScheduleStatus;
import com.loancore360.loan_servicing_service.exception.ResourceNotFoundException;
import com.loancore360.loan_servicing_service.repository.RepaymentRepository;
import com.loancore360.loan_servicing_service.repository.RepaymentScheduleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class RepaymentService {

    private final RepaymentRepository repaymentRepository;
    private final RepaymentScheduleRepository scheduleRepository;
    private final GlLedgerClient glLedgerClient;
    private final LoanAccountClient loanAccountClient;
    private final NotificationClient notificationClient;

    @Transactional
    public RepaymentResponse recordRepayment(RepaymentRequest request) {

        validateLoanAccount(request.getLoanAccountId());

        Repayment repayment = Repayment.builder()
                .loanAccountId(request.getLoanAccountId())
                .paidDate(request.getPaidDate())
                .amount(request.getAmount())
                .mode(request.getMode())
                .component(request.getComponent())
                .status(RepaymentStatus.SUCCESS)
                .build();

        Repayment saved = repaymentRepository.save(repayment);

        if (request.getComponent() == RepaymentComponent.PRINCIPAL
                || request.getComponent() == RepaymentComponent.INTEREST) {
            reconcileSchedule(request.getLoanAccountId(), request.getAmount());
        }

        try {
            glLedgerClient.postEntry(LedgerEntryRequest.builder()
                    .loanAccountId(request.getLoanAccountId())
                    .entryType("CREDIT")
                    .amount(request.getAmount())
                    .narrative("EMI repayment - " + request.getComponent().name()
                            + " via " + request.getMode().name())
                    .source("REPAYMENT")
                    .referenceId(saved.getRepaymentId())
                    .build());

            log.info("GL CREDIT entry posted for repaymentId={} loanAccountId={} amount={}",
                    saved.getRepaymentId(), request.getLoanAccountId(), request.getAmount());

        } catch (Exception e) {
            log.error("GL entry failed for repaymentId={} - {}",
                    saved.getRepaymentId(), e.getMessage());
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
                .orElseThrow(() ->
                        new ResourceNotFoundException("Repayment not found with id: " + repaymentId));
        return toResponse(repayment);
    }

    @Transactional
    public RepaymentResponse updateStatus(Long repaymentId, RepaymentStatusUpdateRequest request) {
        Repayment repayment = repaymentRepository.findById(repaymentId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Repayment not found with id: " + repaymentId));
        repayment.setStatus(request.getStatus());
        return toResponse(repaymentRepository.save(repayment));
    }

    @Transactional(readOnly = true)
    public BigDecimal getTotalRepaidAmount(Long loanAccountId) {
        return repaymentRepository.sumSuccessfulRepaymentsByLoan(loanAccountId);
    }

    /**
     * Reconcile repayment schedule and trigger downstream lifecycle effects.
     */
    private void reconcileSchedule(Long loanAccountId, BigDecimal paidAmount) {

        List<RepaymentSchedule> unpaid = scheduleRepository
                .findByLoanAccountIdOrderByInstallmentNo(loanAccountId)
                .stream()
                .filter(s -> s.getStatus() == ScheduleStatus.DUE
                        || s.getStatus() == ScheduleStatus.OVERDUE)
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

        long remainingUnpaid = scheduleRepository
                .findByLoanAccountIdOrderByInstallmentNo(loanAccountId)
                .stream()
                .filter(s -> s.getStatus() == ScheduleStatus.DUE
                        || s.getStatus() == ScheduleStatus.OVERDUE)
                .count();

        // Loan fully repaid → close disbursement FIRST, then close loan
        if (remainingUnpaid == 0) {
            try {

                // STEP 1: Close disbursement (THIS was your missing root cause)
                try {
                    loanAccountClient.closeDisbursement(loanAccountId);
                    log.info("Disbursement closed for loan {}", loanAccountId);
                } catch (Exception e) {
                    throw new RuntimeException("Disbursement closure FAILED", e); // ✅ DO NOT SWALLOW
                }

                // STEP 2: Close loan account
                loanAccountClient.updateLoanStatus(
                        loanAccountId,
                        new LoanStatusUpdateRequest("CLOSED")
                );

                // STEP 3: Notify
                notificationClient.sendNotification(
                        new NotificationRequest(
                                null,
                                null,
                                "Your loan has been fully repaid and is now closed.",
                                "EMI",
                                "APPROVED"
                        )
                );

                log.info("Loan {} fully repaid → disbursement closed → loan closed",
                        loanAccountId);

            } catch (Exception e) {
                log.error("Failed to complete repayment closure for loan {} - {}",
                        loanAccountId, e.getMessage());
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
                .build();
    }

    private void validateLoanAccount(Long loanAccountId) {
        LoanAccountResponse loanAccount;
        try {
            loanAccount = loanAccountClient.getLoanAccount(loanAccountId);
        } catch (Exception e) {
            throw new ResourceNotFoundException(
                    "Loan account not found: " + loanAccountId);
        }

        if ("CLOSED".equals(loanAccount.getStatus())) {
            throw new IllegalArgumentException(
                    "Cannot record repayment for CLOSED loan account: " + loanAccountId);
        }
        if ("NPA".equals(loanAccount.getStatus())) {
            throw new IllegalArgumentException(
                    "Cannot record repayment for NPA loan account: " + loanAccountId);
        }
    }
}