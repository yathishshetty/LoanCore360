package com.loanAccountandDisbursement.service;

import com.loanAccountandDisbursement.client.GlLedgerClient;
import com.loanAccountandDisbursement.client.LoanServicingClient;
import com.loanAccountandDisbursement.dto.DisbursementDTO;
import com.loanAccountandDisbursement.dto.EmiGenerationRequest;
import com.loanAccountandDisbursement.dto.LedgerEntryRequest;
import com.loanAccountandDisbursement.entity.Disbursement;
import com.loanAccountandDisbursement.entity.LoanAccount;
import com.loanAccountandDisbursement.enums.DisbursementMode;
import com.loanAccountandDisbursement.enums.DisbursementStatus;
import com.loanAccountandDisbursement.enums.LoanStatus;
import com.loanAccountandDisbursement.exception.ResourceNotFoundException;
import com.loanAccountandDisbursement.repository.DisbursementRepository;
import com.loanAccountandDisbursement.repository.LoanAccountRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;

@Service
@Slf4j
public class DisbursementServiceImpl implements DisbursementService {

    private final DisbursementRepository disbursementRepo;
    private final LoanAccountRepository loanRepo;
    private final GlLedgerClient glLedgerClient;
    private final LoanServicingClient loanServicingClient;

    public DisbursementServiceImpl(DisbursementRepository disbursementRepo,
                                   LoanAccountRepository loanRepo,
                                   GlLedgerClient glLedgerClient,
                                   LoanServicingClient loanServicingClient) {
        this.disbursementRepo = disbursementRepo;
        this.loanRepo = loanRepo;
        this.glLedgerClient = glLedgerClient;
        this.loanServicingClient = loanServicingClient;
    }

    @Override
    public DisbursementDTO disburseLoan(DisbursementDTO dto) {

        // ── Chain 2A: LoanAccount must exist ──────────────────────────────────
        LoanAccount loan = loanRepo.findById(dto.getLoanAccountId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Loan account not found: " + dto.getLoanAccountId()));

        // ── Chain 2B: LoanAccount must be ACTIVE ──────────────────────────────
        if (loan.getStatus() == LoanStatus.CLOSED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Cannot disburse to a CLOSED loan account: "
                            + dto.getLoanAccountId());
        }
        if (loan.getStatus() == LoanStatus.NPA) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Cannot disburse to an NPA loan account: "
                            + dto.getLoanAccountId());
        }

        // ── Chain 2C: Amount cannot exceed sanctioned amount ──────────────────
        if (dto.getAmount().compareTo(loan.getSanctionedAmount()) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Disbursement amount " + dto.getAmount()
                            + " exceeds sanctioned amount " + loan.getSanctionedAmount()
                            + " for loan account: " + dto.getLoanAccountId());
        }

        // ── Chain 2D: Total disbursed cannot exceed sanctioned amount ──────────
        BigDecimal totalAlreadyDisbursed = disbursementRepo
                .findByLoanAccount(loan)
                .stream()
                .filter(d -> d.getStatus() == DisbursementStatus.POSTED)
                .map(Disbursement::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (totalAlreadyDisbursed.add(dto.getAmount())
                .compareTo(loan.getSanctionedAmount()) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Total disbursement would exceed sanctioned amount. "
                            + "Already disbursed: " + totalAlreadyDisbursed
                            + ", Requested: " + dto.getAmount()
                            + ", Sanctioned: " + loan.getSanctionedAmount());
        }

        // ── Create disbursement ───────────────────────────────────────────────
        Disbursement dis = new Disbursement();
        dis.setLoanAccount(loan);
        dis.setAmount(dto.getAmount());
        dis.setDisbursementDate(LocalDate.now());
        dis.setMode(DisbursementMode.valueOf(dto.getMode()));
        dis.setStatus(DisbursementStatus.POSTED);

        Disbursement saved = disbursementRepo.save(dis);

        log.info("Disbursement {} posted for loanAccountId={} amount={}",
                saved.getDisbursementId(), loan.getLoanAccountId(), dto.getAmount());

        // ── Post DEBIT entry to GL ledger ─────────────────────────────────────
        try {
            glLedgerClient.postEntry(LedgerEntryRequest.builder()
                    .loanAccountId(loan.getLoanAccountId())
                    .entryType("DEBIT")
                    .amount(dto.getAmount())
                    .narrative("Loan disbursement — " + loan.getLoanNumber())
                    .source("DISBURSEMENT")
                    .referenceId(saved.getDisbursementId())
                    .build());

            log.info("GL DEBIT entry posted for disbursementId={} amount={}",
                    saved.getDisbursementId(), dto.getAmount());

        } catch (Exception e) {
            log.error("GL entry failed for disbursementId={} — {}",
                    saved.getDisbursementId(), e.getMessage());
        }

        // ── Chain 3: Auto-generate repayment schedule ─────────────────────────
        try {
            loanServicingClient.generateSchedule(new EmiGenerationRequest(
                    loan.getLoanAccountId(),
                    loan.getSanctionedAmount(),
                    BigDecimal.valueOf(loan.getInterestRate()),
                    loan.getTenureMonths(),
                    loan.getStartDate()
            ));
            log.info("EMI schedule generated for loanAccountId={}",
                    loan.getLoanAccountId());

        } catch (Exception e) {
            log.error("EMI schedule generation failed for loanAccountId={} — {}",
                    loan.getLoanAccountId(), e.getMessage());
        }

        return dto;
    }
}