package com.loanAccountandDisbursement.service;

import com.loanAccountandDisbursement.client.LoanApplicationClient;
import com.loanAccountandDisbursement.dto.LoanAccountDTO;
import com.loanAccountandDisbursement.dto.LoanAppApiResponse;
import com.loanAccountandDisbursement.dto.LoanAppResponse;
import com.loanAccountandDisbursement.entity.LoanAccount;
import com.loanAccountandDisbursement.enums.LoanStatus;
import com.loanAccountandDisbursement.exception.ResourceNotFoundException;
import com.loanAccountandDisbursement.repository.LoanAccountRepository;
import feign.FeignException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

@Service
@Slf4j
public class LoanAccountServiceImpl implements LoanAccountService {

    private final LoanAccountRepository loanRepo;
    private final LoanApplicationClient loanApplicationClient;

    public LoanAccountServiceImpl(LoanAccountRepository loanRepo,
                                  LoanApplicationClient loanApplicationClient) {
        this.loanRepo = loanRepo;
        this.loanApplicationClient = loanApplicationClient;
    }

    @Override
    public LoanAccount createLoanAccount(LoanAccountDTO dto) {

        // ── Validate: Application must exist ──────────────────────────────────
        LoanAppResponse application = fetchApplication(dto.getApplicationId());

        // ── Validate: Application must be APPROVED ────────────────────────────
        if (!"APPROVED".equals(application.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Loan account can only be created for APPROVED applications. " +
                            "Current status: " + application.getStatus());
        }
        if (dto.getSanctionedAmount()
                .compareTo(application.getRequestedAmount()) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Sanctioned amount " + dto.getSanctionedAmount()
                            + " cannot exceed requested amount "
                            + application.getRequestedAmount()
                            + " for application: " + dto.getApplicationId());
        }
        // ── Validate: No duplicate account for same application ───────────────
        if (loanRepo.findByApplicationId(dto.getApplicationId()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A loan account already exists for application: "
                            + dto.getApplicationId());
        }

        // ── Create loan account ───────────────────────────────────────────────
        LoanAccount loan = new LoanAccount();
        loan.setApplicationId(dto.getApplicationId());
        loan.setLoanNumber(dto.getLoanNumber());
        loan.setSanctionedAmount(dto.getSanctionedAmount());
        loan.setInterestRate(dto.getInterestRate());
        loan.setTenureMonths(dto.getTenureMonths());
        loan.setEmiAmount(dto.getEmiAmount());
        loan.setStatus(LoanStatus.ACTIVE);
        loan.setStartDate(LocalDate.now());

        LoanAccount saved = loanRepo.save(loan);

        log.info("Loan account {} created for applicationId={}",
                saved.getLoanAccountId(), dto.getApplicationId());

        return saved;
    }

    @Override
    public LoanAccount getLoanAccount(Long id) {
        return loanRepo.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Loan account not found: " + id));
    }

    // ── Private helper — clean separation of Feign logic ─────────────────────
    private LoanAppResponse fetchApplication(Long applicationId) {
        try {
            LoanAppApiResponse apiResponse =
                    loanApplicationClient.getApplication(applicationId);

            if (apiResponse == null || apiResponse.getData() == null) {
                throw new ResourceNotFoundException(
                        "Loan application not found: " + applicationId);
            }
            return apiResponse.getData();

        } catch (ResourceNotFoundException e) {
            throw e; // rethrow as-is → 404

        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException(
                    "Loan application not found: " + applicationId); // → 404

        } catch (FeignException e) {
            log.error("Feign error verifying application {} — status={} message={}",
                    applicationId, e.status(), e.getMessage());
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to verify application. Try again later."); // → 503

        } catch (Exception e) {
            log.error("Unexpected error verifying application {} — {}",
                    applicationId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to verify application. Try again later."); // → 503
        }
    }

    @Override
    public LoanAccount updateStatus(Long id, String status) {
        LoanAccount loan = loanRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Loan account not found: " + id));

        LoanStatus currentStatus = loan.getStatus();
        LoanStatus newStatus;

        try {
            newStatus = LoanStatus.valueOf(status);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Invalid loan status: " + status);
        }

        // ── Validate: only ACTIVE loans can be transitioned ──────────────────
        if (currentStatus != LoanStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Cannot update status of a " + currentStatus + " loan account: " + id
                            + ". Only ACTIVE loans can be transitioned.");
        }

        // ── Validate: only valid target statuses allowed ──────────────────────
        if (newStatus != LoanStatus.CLOSED && newStatus != LoanStatus.NPA) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Invalid status transition. ACTIVE loan can only move to CLOSED or NPA.");
        }

        loan.setStatus(newStatus);
        LoanAccount updated = loanRepo.save(loan);
        log.info("Loan account {} status updated from {} to {}",
                id, currentStatus, newStatus);
        return updated;
    }
}