package com.loanAccountandDisbursement.service;

import com.loanAccountandDisbursement.client.GlLedgerClient;
import com.loanAccountandDisbursement.client.LoanApplicationClient;
import com.loanAccountandDisbursement.client.LoanServicingClient;
import com.loanAccountandDisbursement.client.NotificationClient;
import com.loanAccountandDisbursement.dto.DisbursementDTO;
import com.loanAccountandDisbursement.dto.EmiGenerationRequest;
import com.loanAccountandDisbursement.dto.LedgerEntryRequest;
import com.loanAccountandDisbursement.dto.NotificationRequest;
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
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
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
    private final NotificationClient notificationClient;
    private final LoanApplicationClient loanApplicationClient;

    public DisbursementServiceImpl(
            DisbursementRepository disbursementRepo,
            LoanAccountRepository loanRepo,
            GlLedgerClient glLedgerClient,
            LoanServicingClient loanServicingClient,
            NotificationClient notificationClient,
            LoanApplicationClient loanApplicationClient
    ) {
        this.disbursementRepo = disbursementRepo;
        this.loanRepo = loanRepo;
        this.glLedgerClient = glLedgerClient;
        this.loanServicingClient = loanServicingClient;
        this.notificationClient = notificationClient;
        this.loanApplicationClient = loanApplicationClient;
    }

    // Transactional so that if schedule generation fails, the disbursement
    // row is rolled back too. GL entry is via Feign (cross-service) and will
    // not roll back automatically - the operator will need to reconcile that
    // manually in the rare case it happens. The previous code swallowed the
    // schedule failure and left disbursements with no schedule, which is
    // worse than failing loudly.
    @Override
    @Transactional
    public DisbursementDTO disburseLoan(DisbursementDTO dto) {

        LoanAccount loan = loanRepo.findById(dto.getLoanAccountId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Loan account not found: " + dto.getLoanAccountId()));

        boolean hasActiveDisbursement = disbursementRepo
                .findByLoanAccount(loan)
                .stream()
                .anyMatch(d -> d.getStatus() == DisbursementStatus.POSTED);

        if (hasActiveDisbursement) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Previous disbursement still active. Close it first.");
        }

        if (loan.getStatus() == LoanStatus.CLOSED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Cannot disburse to a CLOSED loan account: " + dto.getLoanAccountId());
        }
        if (loan.getStatus() == LoanStatus.NPA) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Cannot disburse to an NPA loan account: " + dto.getLoanAccountId());
        }

        if (dto.getAmount().compareTo(loan.getSanctionedAmount()) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Disbursement amount " + dto.getAmount()
                            + " exceeds sanctioned amount "
                            + loan.getSanctionedAmount());
        }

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

        Disbursement dis = new Disbursement();
        dis.setLoanAccount(loan);
        dis.setAmount(dto.getAmount());
        dis.setDisbursementDate(LocalDate.now());
        dis.setMode(DisbursementMode.valueOf(dto.getMode().toUpperCase()));
        dis.setStatus(DisbursementStatus.POSTED);

        Disbursement saved = disbursementRepo.save(dis);

        log.info("Disbursement {} posted for loanAccountId={} amount={}",
                saved.getDisbursementId(), loan.getLoanAccountId(), dto.getAmount());

        // Post DEBIT entry to GL
        try {
            glLedgerClient.postEntry(LedgerEntryRequest.builder()
                    .loanAccountId(loan.getLoanAccountId())
                    .entryType("DEBIT")
                    .amount(dto.getAmount())
                    .narrative("Loan disbursement - " + loan.getLoanNumber())
                    .source("DISBURSEMENT")
                    .referenceId(saved.getDisbursementId())
                    .build());
            log.info("GL DEBIT entry posted for disbursementId={}",
                    saved.getDisbursementId());
        } catch (Exception e) {
            log.error("GL entry failed for disbursementId={} - {}",
                    saved.getDisbursementId(), e.getMessage());
        }

        // Auto-generate EMI schedule. This is a hard dependency of disbursement -
        // a disbursed loan with no schedule is not serviceable. If any of the
        // fields needed by the servicing service are missing, fail loudly with
        // a clear message so ops can fix the loan account before retrying. The
        // previous version caught everything and continued, which is how we
        // ended up with disbursement rows and an empty repayment_schedule.
        if (loan.getInterestRate() == null) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Loan account " + loan.getLoanAccountId()
                            + " has no interestRate set - cannot generate schedule.");
        }
        if (loan.getTenureMonths() == null) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Loan account " + loan.getLoanAccountId()
                            + " has no tenureMonths set - cannot generate schedule.");
        }
        if (loan.getStartDate() == null) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Loan account " + loan.getLoanAccountId()
                            + " has no startDate set - cannot generate schedule.");
        }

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
            log.error("EMI schedule generation failed for loanAccountId={} - {}",
                    loan.getLoanAccountId(), e.getMessage(), e);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Disbursement could not be completed: EMI schedule generation "
                            + "failed (" + e.getMessage() + "). Disbursement has "
                            + "been rolled back. Please verify loan-servicing-service "
                            + "is running and the loan account has valid "
                            + "interestRate, tenureMonths and startDate.");
        }

        // ✅ Notify customer (FIXED: status is NOT null)
        try {
            Long applicationId = loan.getApplicationId();
            ResponseEntity<Long> userIdResponse =
                    loanApplicationClient.getCustomerUserId(applicationId);
            Long customerUserId = userIdResponse != null
                    ? userIdResponse.getBody() : null;

            if (customerUserId != null) {
                notificationClient.sendNotification(
                        new NotificationRequest(
                                customerUserId,
                                applicationId,
                                "Your loan of " + dto.getAmount()
                                        + " has been disbursed successfully. "
                                        + "Loan Account: " + loan.getLoanNumber(),
                                "DISBURSEMENT",
                                "APPROVED"
                        )
                );
                log.info("Disbursement notification sent to userId={}",
                        customerUserId);
            }
        } catch (Exception e) {
            log.warn("Disbursement notification failed for loanAccountId={}: {}",
                    loan.getLoanAccountId(), e.getMessage());
        }

        return dto;
    }
    public void closeDisbursement(Long disbursementId) {

        Disbursement dis = disbursementRepo.findById(disbursementId)
                .orElseThrow(() -> new ResourceNotFoundException("Not found"));

        dis.setStatus(DisbursementStatus.CLOSED);  // ✅ THIS LINE

        disbursementRepo.save(dis);
    }
    public void closeDisbursementByLoanAccount(Long loanAccountId) {

        LoanAccount loan = loanRepo.findById(loanAccountId)
                .orElseThrow(() -> new ResourceNotFoundException("Loan not found"));

        Disbursement dis = disbursementRepo.findByLoanAccount(loan)
                .stream()
                .filter(d -> d.getStatus() == DisbursementStatus.POSTED)
                .findFirst()
                .orElseThrow();

        dis.setStatus(DisbursementStatus.CLOSED);

        disbursementRepo.save(dis);
    }

    @Override
    public java.util.List<DisbursementDTO> getAllDisbursements() {
        return disbursementRepo.findAll(
                org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Direction.DESC, "disbursementDate"))
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Override
    public java.util.List<DisbursementDTO> getDisbursementsForLoan(Long loanAccountId) {
        LoanAccount loan = loanRepo.findById(loanAccountId)
                .orElseThrow(() -> new ResourceNotFoundException("Loan not found: " + loanAccountId));
        return disbursementRepo.findByLoanAccount(loan).stream()
                .sorted((a, b) -> b.getDisbursementDate().compareTo(a.getDisbursementDate()))
                .map(this::toDto)
                .toList();
    }

    /** Disbursement entity → DTO. Field-by-field; LoanAccount is flattened to its id. */
    private DisbursementDTO toDto(Disbursement d) {
        DisbursementDTO dto = new DisbursementDTO();
        dto.setDisbursementId(d.getDisbursementId());
        dto.setLoanAccountId(d.getLoanAccount() != null ? d.getLoanAccount().getLoanAccountId() : null);
        dto.setAmount(d.getAmount());
        dto.setDisbursementDate(d.getDisbursementDate());
        dto.setMode(d.getMode() != null ? d.getMode().name() : null);
        dto.setStatus(d.getStatus() != null ? d.getStatus().name() : null);
        return dto;
    }
}