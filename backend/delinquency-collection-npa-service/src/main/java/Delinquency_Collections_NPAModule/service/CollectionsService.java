package Delinquency_Collections_NPAModule.service;

import Delinquency_Collections_NPAModule.client.LoanAccountClient;
import Delinquency_Collections_NPAModule.client.LoanServicingClient;
import Delinquency_Collections_NPAModule.dto.CollectionActionRequest;
import Delinquency_Collections_NPAModule.dto.DelinquencyResponseDTO;
import Delinquency_Collections_NPAModule.dto.LoanAccountStatusRequest;
import Delinquency_Collections_NPAModule.dto.RepaymentScheduleResponse;
import Delinquency_Collections_NPAModule.entity.CollectionAction;
import Delinquency_Collections_NPAModule.entity.DelinquencyRecord;
import Delinquency_Collections_NPAModule.enums.Status;
import Delinquency_Collections_NPAModule.exception.ResourceNotFoundException;
import Delinquency_Collections_NPAModule.repository.CollectionActionRepository;
import Delinquency_Collections_NPAModule.repository.DelinquencyRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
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

        return updateBucketMovement(loanAccountId, dpd);
    }

    // ── Internal bucket logic - still usable directly if needed ──────────────
    public DelinquencyResponseDTO updateBucketMovement(Long loanId, Integer dpd) {
        DelinquencyRecord entity = delinquencyRepository.findByLoanAccountId(loanId)
                .orElse(new DelinquencyRecord());

        entity.setLoanAccountId(loanId);
        entity.setDaysPastDue(dpd);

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
            entity.setStatus(Status.NPA);

            // ── Chain 7: DPD > 90 → flip LoanAccount to NPA ──────────────────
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

        return DelinquencyResponseDTO.builder()
                .loanId(savedEntity.getLoanAccountId())
                .dpd(savedEntity.getDaysPastDue())
                .currentBucket(savedEntity.getBucket())
                .accountStatus(savedEntity.getStatus())
                .message("Bucket status updated successfully")
                .build();
    }

    // Returns all non-resolved delinquency records - feeds Collections dashboard.
    public List<DelinquencyResponseDTO> getAllOverdue() {
        return delinquencyRepository.findAll().stream()
                .filter(d -> d.getStatus() != Status.RESOLVED)
                .map(d -> DelinquencyResponseDTO.builder()
                        .loanId(d.getLoanAccountId())
                        .dpd(d.getDaysPastDue())
                        .currentBucket(d.getBucket())
                        .accountStatus(d.getStatus())
                        .build())
                .toList();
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
        return DelinquencyResponseDTO.builder()
                .loanId(saved.getLoanAccountId())
                .dpd(0)
                .currentBucket("0-30")
                .accountStatus(Status.RESOLVED)
                .message("Delinquency resolved - loan account closed")
                .build();
    }
}