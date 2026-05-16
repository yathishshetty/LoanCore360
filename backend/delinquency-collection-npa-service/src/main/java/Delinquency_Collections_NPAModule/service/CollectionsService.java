package Delinquency_Collections_NPAModule.service;

import Delinquency_Collections_NPAModule.client.LoanAccountClient;
import Delinquency_Collections_NPAModule.client.LoanApplicationClient;
import Delinquency_Collections_NPAModule.client.LoanServicingClient;
import Delinquency_Collections_NPAModule.client.NotificationClient;
import Delinquency_Collections_NPAModule.dto.CollectionActionRequest;
import Delinquency_Collections_NPAModule.dto.DelinquencyResponseDTO;
import Delinquency_Collections_NPAModule.dto.LoanAccountInfo;
import Delinquency_Collections_NPAModule.dto.LoanAccountStatusRequest;
import Delinquency_Collections_NPAModule.dto.NotificationRequest;
import Delinquency_Collections_NPAModule.dto.NotifyCustomerRequest;
import Delinquency_Collections_NPAModule.dto.RepaymentScheduleResponse;
import Delinquency_Collections_NPAModule.entity.CollectionAction;
import Delinquency_Collections_NPAModule.entity.DelinquencyRecord;
import Delinquency_Collections_NPAModule.enums.ActionType;
import Delinquency_Collections_NPAModule.enums.Status;
import Delinquency_Collections_NPAModule.exception.ResourceNotFoundException;
import Delinquency_Collections_NPAModule.repository.CollectionActionRepository;
import Delinquency_Collections_NPAModule.repository.DelinquencyRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class CollectionsService {

    private final DelinquencyRepository delinquencyRepository;
    private final CollectionActionRepository collectionActionRepository;
    private final LoanServicingClient loanServicingClient;
    private final LoanAccountClient loanAccountClient;
    private final LoanApplicationClient loanApplicationClient;
    private final NotificationClient notificationClient;

    // ── Chain 6: Calculate DPD from real schedule data ────────────────────────
    public DelinquencyResponseDTO syncBucketFromSchedule(Long loanAccountId) {

        // Fetch schedule from loan-servicing-service
        List<RepaymentScheduleResponse> schedule;
        try {
            schedule = loanServicingClient.getSchedule(loanAccountId);
        } catch (Exception e) {
            log.error("Failed to fetch schedule for loanAccountId={} - {}",
                    loanAccountId, e.getMessage());
            throw new ResourceNotFoundException(
                    "Could not fetch schedule for loan account: " + loanAccountId);
        }

        // Find oldest OVERDUE installment
        RepaymentScheduleResponse oldestOverdue = schedule.stream()
                .filter(s -> "OVERDUE".equals(s.getStatus())
                        || "DUE".equals(s.getStatus()) && s.getDueDate().isBefore(LocalDate.now()))
                .min(Comparator.comparing(RepaymentScheduleResponse::getDueDate))
                .orElse(null);

        // If nothing overdue - loan is current, DPD = 0
        int dpd = 0;
        if (oldestOverdue != null) {
            dpd = (int) ChronoUnit.DAYS.between(oldestOverdue.getDueDate(), LocalDate.now());
        }

        // Reuse the schedule we already fetched for overdueAmount; skip a
        // duplicate Feign call inside updateBucketMovement.
        BigDecimal overdueAmount = fetchOverdueAmountFromSchedule(schedule);

        // Auto-resolve: if the schedule is fully repaid (every installment is
        // PAID and there's nothing left to chase), don't keep this loan on the
        // overdue dashboard - flip the delinquency record to RESOLVED and
        // return early. This implements the "once the repayment is fully done,
        // remove from collections officer dashboard" requirement.
        if (isFullyRepaid(schedule)) {
            DelinquencyRecord existing = delinquencyRepository
                    .findByLoanAccountId(loanAccountId)
                    .orElse(null);
            if (existing != null && existing.getStatus() != Status.RESOLVED) {
                existing.setDaysPastDue(0);
                existing.setBucket("0-30");
                existing.setStatus(Status.RESOLVED);
                delinquencyRepository.save(existing);
                log.info("Auto-resolved delinquency for loanAccountId={} - all "
                        + "installments paid", loanAccountId);
            }
            DelinquencyResponseDTO resolved = toEnrichedResponse(
                    existing != null ? existing : newCleanRecord(loanAccountId),
                    "Loan fully repaid - delinquency resolved");
            resolved.setOverdueAmount(BigDecimal.ZERO);
            return resolved;
        }

        DelinquencyResponseDTO result = updateBucketMovement(loanAccountId, dpd);
        result.setOverdueAmount(overdueAmount);
        return result;
    }

    // ── Internal bucket logic - still usable directly if needed ──────────────
    public DelinquencyResponseDTO updateBucketMovement(Long loanId, Integer dpd) {
        DelinquencyRecord entity = delinquencyRepository.findByLoanAccountId(loanId)
                .orElse(new DelinquencyRecord());

        entity.setLoanAccountId(loanId);
        entity.setDaysPastDue(dpd);

        boolean flippedToNpa = false;

        // Standard Banking Bucket Logic
        if (dpd <= 30) {
            entity.setBucket("0-30");
            entity.setStatus(Status.ACTIVE);
        } else if (dpd <= 60) {
            entity.setBucket("31-60");
            entity.setStatus(Status.ACTIVE);
        } else if (dpd <= 90) {
            entity.setBucket("61-90");
            entity.setStatus(Status.ACTIVE);
        } else {
            entity.setBucket("90+");
            // Only flip + propagate if we weren't already NPA - otherwise we
            // churn redundant status updates on every dashboard refresh.
            flippedToNpa = entity.getStatus() != Status.NPA;
            entity.setStatus(Status.NPA);

            // ── Chain 7: DPD > 90 → flip this LoanAccount to NPA ─────────────
            try {
                loanAccountClient.updateLoanStatus(loanId,
                        new LoanAccountStatusRequest("NPA"));
                log.info("Loan account {} flipped to NPA - DPD={}", loanId, dpd);
            } catch (Exception e) {
                log.error("Failed to flip loan account {} to NPA - {}",
                        loanId, e.getMessage());
            }
        }

        DelinquencyRecord savedEntity = delinquencyRepository.save(entity);

        // Phase 3: cross-loan NPA propagation. If this loan just flipped to
        // NPA, every OTHER ACTIVE loan held by the same customer also flips
        // to NPA. Banking convention is that one defaulted exposure
        // contaminates a customer's whole book.
        if (flippedToNpa) {
            propagateNpaAcrossCustomerLoans(loanId);
        }

        return toEnrichedResponse(savedEntity, "Bucket status updated successfully");
    }

    // Returns all non-resolved delinquency records - feeds Collections dashboard.
    // Side-effect: each record is sync'd against its current schedule so a
    // fully-repaid loan auto-drops off without the collections officer having
    // to remember to click Resolve.
    public List<DelinquencyResponseDTO> getAllOverdue() {
        List<DelinquencyResponseDTO> out = new ArrayList<>();
        for (DelinquencyRecord d : delinquencyRepository.findAll()) {
            if (d.getStatus() == Status.RESOLVED) {
                continue;
            }
            // Best-effort auto-resolve check: pull the schedule; if every
            // installment is PAID, retire this record and skip it from the
            // result. Any Feign failure → fall through and include the
            // record so the dashboard stays usable.
            List<RepaymentScheduleResponse> schedule =
                    loadScheduleQuietly(d.getLoanAccountId());
            if (isFullyRepaid(schedule)) {
                d.setDaysPastDue(0);
                d.setBucket("0-30");
                d.setStatus(Status.RESOLVED);
                delinquencyRepository.save(d);
                log.info("Auto-resolved loanAccountId={} during dashboard "
                        + "refresh - all installments paid", d.getLoanAccountId());
                continue;
            }
            out.add(toEnrichedResponse(d, null));
        }
        return out;
    }

    public String saveAction(CollectionActionRequest request) {
        CollectionAction action = new CollectionAction();
        action.setLoanAccountId(request.getLoanAccountId());
        action.setActionType(request.getActionType());
        action.setNotes(request.getNotes());
        action.setActionDate(LocalDateTime.now());
        collectionActionRepository.save(action);
        return "Collection Action '" + request.getActionType()
                + "' logged for Loan ID: " + request.getLoanAccountId();
    }

    // ── Phase 2: Custom notification from collections officer ────────────────
    //
    // The collections officer writes a free-form message to an overdue
    // customer. We resolve the customer's userId by hopping:
    //
    //   loanAccountId -> applicationId (loan-account-and-disburse-service)
    //                 -> customerUserId (loan-app-mngmt-service)
    //
    // then POST it to notification-service. We also record a CollectionAction
    // of type EMAIL so it shows up in the audit trail for that loan and
    // counts as evidence of contact for regulators.
    //
    // We refuse to notify a delinquency that's already RESOLVED, because
    // there's no reason to chase a customer who's caught up.
    public DelinquencyResponseDTO notifyCustomer(Long loanAccountId,
                                                 NotifyCustomerRequest req) {
        DelinquencyRecord record = delinquencyRepository
                .findByLoanAccountId(loanAccountId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No delinquency record for loan account: " + loanAccountId));

        if (record.getStatus() == Status.RESOLVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Loan " + loanAccountId + " is already resolved; "
                            + "no notification needed.");
        }

        // Step 1: applicationId from loan-account
        LoanAccountInfo loanInfo;
        try {
            loanInfo = loanAccountClient.getLoanAccountInternal(loanAccountId);
        } catch (Exception e) {
            log.error("Failed to fetch loan account {} for notification - {}",
                    loanAccountId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Could not look up customer for this loan. Try again.");
        }
        if (loanInfo == null || loanInfo.getApplicationId() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Loan account " + loanAccountId
                            + " has no linked application; cannot notify.");
        }

        // Step 2: customerUserId from loan-app-mngmt
        Long customerUserId;
        try {
            ResponseEntity<Long> resp = loanApplicationClient
                    .getCustomerUserId(loanInfo.getApplicationId());
            customerUserId = resp != null ? resp.getBody() : null;
        } catch (Exception e) {
            log.error("Failed to fetch customerUserId for applicationId={} - {}",
                    loanInfo.getApplicationId(), e.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Could not resolve the customer to notify. Try again.");
        }
        if (customerUserId == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Customer record missing for application "
                            + loanInfo.getApplicationId());
        }

        // Step 3: POST to notification-service. The customer sees this in
        // their Notifications page. We deliberately don't include the loan
        // number here because the message body is the officer's own words;
        // they can reference the loan if needed.
        try {
            notificationClient.sendNotification(new NotificationRequest(
                    customerUserId,
                    loanInfo.getApplicationId(),
                    req.getMessage(),
                    "DELINQUENCY",
                    record.getStatus() == Status.NPA ? "NPA" : "OVERDUE"
            ));
            log.info("Delinquency notification sent for loanAccountId={} -> "
                    + "userId={} ({} chars)",
                    loanAccountId, customerUserId, req.getMessage().length());
        } catch (Exception e) {
            log.error("Failed to send delinquency notification for "
                    + "loanAccountId={} - {}", loanAccountId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Notification service is not reachable right now.");
        }

        // Step 4: audit trail. Log the message body as a CollectionAction of
        // type EMAIL so it appears in /history/{loanId} for the loan, with
        // the officer's wording preserved verbatim.
        CollectionAction audit = new CollectionAction();
        audit.setLoanAccountId(loanAccountId);
        audit.setActionType(ActionType.EMAIL);
        audit.setNotes(req.getMessage());
        audit.setActionDate(LocalDateTime.now());
        collectionActionRepository.save(audit);

        return toEnrichedResponse(record, "Notification sent to customer");
    }

    // ── Phase 3: cross-loan NPA propagation ──────────────────────────────────
    //
    // Triggered after a loan flips to NPA. Walk:
    //   trigger loan -> applicationId -> customerId -> all loans of customer
    // and flip every ACTIVE loan to NPA. Already-NPA and CLOSED loans are
    // skipped. Each failure is logged but does not abort the propagation -
    // we'd rather catch as many loans as we can than fail the whole batch.
    private void propagateNpaAcrossCustomerLoans(Long triggerLoanId) {
        try {
            LoanAccountInfo trigger = loanAccountClient.getLoanAccountInternal(triggerLoanId);
            if (trigger == null || trigger.getApplicationId() == null) {
                log.warn("Cannot propagate NPA for loanAccountId={} - no applicationId",
                        triggerLoanId);
                return;
            }
            ResponseEntity<Long> custResp = loanApplicationClient
                    .getCustomerId(trigger.getApplicationId());
            Long customerId = custResp != null ? custResp.getBody() : null;
            if (customerId == null) {
                log.warn("Cannot propagate NPA for loanAccountId={} - no customerId "
                        + "on application {}", triggerLoanId, trigger.getApplicationId());
                return;
            }

            List<LoanAccountInfo> siblings =
                    loanAccountClient.getLoansByCustomerInternal(customerId);
            if (siblings == null || siblings.isEmpty()) {
                return;
            }

            int flipped = 0;
            for (LoanAccountInfo sibling : siblings) {
                if (sibling == null || sibling.getLoanAccountId() == null) continue;
                if (sibling.getLoanAccountId().equals(triggerLoanId)) continue;
                if (!"ACTIVE".equalsIgnoreCase(sibling.getStatus())) {
                    // CLOSED loans stay CLOSED; already-NPA stays NPA. We only
                    // contaminate live exposure.
                    continue;
                }
                try {
                    loanAccountClient.updateLoanStatus(
                            sibling.getLoanAccountId(),
                            new LoanAccountStatusRequest("NPA"));
                    // Mirror the delinquency record so the Collections
                    // dashboard reflects the contagion even before the next
                    // sync-status cycle runs for that loan.
                    DelinquencyRecord contagion = delinquencyRepository
                            .findByLoanAccountId(sibling.getLoanAccountId())
                            .orElse(new DelinquencyRecord());
                    contagion.setLoanAccountId(sibling.getLoanAccountId());
                    contagion.setBucket("90+");
                    contagion.setStatus(Status.NPA);
                    if (contagion.getDaysPastDue() == null
                            || contagion.getDaysPastDue() < 91) {
                        contagion.setDaysPastDue(91);
                    }
                    delinquencyRepository.save(contagion);
                    flipped++;
                } catch (Exception e) {
                    log.error("Cross-loan NPA: failed to flip sibling "
                            + "loanAccountId={} - {}",
                            sibling.getLoanAccountId(), e.getMessage());
                }
            }
            if (flipped > 0) {
                log.info("Cross-loan NPA propagation: trigger loanAccountId={}, "
                        + "customerId={}, additional loans flipped={}",
                        triggerLoanId, customerId, flipped);
            }
        } catch (Exception e) {
            log.error("Cross-loan NPA propagation failed for trigger loanAccountId={} - {}",
                    triggerLoanId, e.getMessage());
        }
    }

    // ── Enrichment helpers ────────────────────────────────────────────────────
    private String fetchCustomerName(Long loanAccountId) {
        try {
            LoanAccountInfo info = loanAccountClient.getLoanAccountInternal(loanAccountId);
            return info != null ? info.getCustomerName() : null;
        } catch (Exception e) {
            log.warn("Could not fetch customerName for loanAccountId={}: {}",
                    loanAccountId, e.getMessage());
            return null;
        }
    }

    private BigDecimal fetchOverdueAmount(Long loanAccountId) {
        return fetchOverdueAmountFromSchedule(loadScheduleQuietly(loanAccountId));
    }

    private List<RepaymentScheduleResponse> loadScheduleQuietly(Long loanAccountId) {
        try {
            return loanServicingClient.getSchedule(loanAccountId);
        } catch (Exception e) {
            log.warn("Could not fetch schedule for loanAccountId={}: {}",
                    loanAccountId, e.getMessage());
            return List.of();
        }
    }

    private BigDecimal fetchOverdueAmountFromSchedule(List<RepaymentScheduleResponse> schedule) {
        if (schedule == null || schedule.isEmpty()) return BigDecimal.ZERO;
        return schedule.stream()
                .filter(s -> "OVERDUE".equals(s.getStatus())
                        || ("DUE".equals(s.getStatus())
                                && s.getDueDate() != null
                                && s.getDueDate().isBefore(LocalDate.now())))
                .map(RepaymentScheduleResponse::getTotalDue)
                .filter(java.util.Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    // A schedule counts as fully repaid only when it has at least one row
    // (so we don't auto-resolve a brand-new loan with no schedule yet) and
    // every row is PAID. Anything DUE or OVERDUE means the customer still
    // owes something and we should keep them on the dashboard.
    private boolean isFullyRepaid(List<RepaymentScheduleResponse> schedule) {
        if (schedule == null || schedule.isEmpty()) return false;
        return schedule.stream().allMatch(s -> "PAID".equals(s.getStatus()));
    }

    private DelinquencyRecord newCleanRecord(Long loanAccountId) {
        DelinquencyRecord r = new DelinquencyRecord();
        r.setLoanAccountId(loanAccountId);
        r.setDaysPastDue(0);
        r.setBucket("0-30");
        r.setStatus(Status.RESOLVED);
        return r;
    }

    private DelinquencyResponseDTO toEnrichedResponse(DelinquencyRecord d, String message) {
        return DelinquencyResponseDTO.builder()
                .loanId(d.getLoanAccountId())
                .dpd(d.getDaysPastDue())
                .currentBucket(d.getBucket())
                .accountStatus(d.getStatus())
                .message(message)
                .customerName(fetchCustomerName(d.getLoanAccountId()))
                .overdueAmount(fetchOverdueAmount(d.getLoanAccountId()))
                .build();
    }

    public List<CollectionAction> getHistory(Long loanId) {
        List<CollectionAction> history =
                collectionActionRepository.findByLoanAccountId(loanId);
        if (history.isEmpty()) {
            throw new ResourceNotFoundException(
                    "No collection history found for Loan ID: " + loanId);
        }
        return history;
    }

    public DelinquencyResponseDTO resolveDelinquency(Long loanAccountId) {
        DelinquencyRecord entity = delinquencyRepository
                .findByLoanAccountId(loanAccountId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No delinquency record found for loan account: "
                                + loanAccountId));
        entity.setDaysPastDue(0);
        entity.setBucket("0-30");
        entity.setStatus(Status.RESOLVED);
        DelinquencyRecord saved = delinquencyRepository.save(entity);
        log.info("Delinquency resolved for loanAccountId={}", loanAccountId);
        return toEnrichedResponse(saved, "Delinquency resolved - loan account current");
    }
}
