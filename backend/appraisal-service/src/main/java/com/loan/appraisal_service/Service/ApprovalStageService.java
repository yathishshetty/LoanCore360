package com.loan.appraisal_service.Service;

import com.loan.appraisal_service.client.LoanApplicationClient;
import com.loan.appraisal_service.dto.ApprovalResponse;
import com.loan.appraisal_service.dto.InternalStatusUpdateRequest;
import com.loan.appraisal_service.entity.ApprovalStage;
import com.loan.appraisal_service.enums.Decision;
import com.loan.appraisal_service.exception.InvalidDecisionException;
import com.loan.appraisal_service.repository.ApprovalStageRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Slf4j
public class ApprovalStageService {

    private final ApprovalStageRepository approvalStageRepository;
    private final LoanApplicationClient loanApplicationClient;

    public ApprovalStageService(ApprovalStageRepository approvalStageRepository,
                                LoanApplicationClient loanApplicationClient) {
        this.approvalStageRepository = approvalStageRepository;
        this.loanApplicationClient = loanApplicationClient;
    }

    @Transactional
    public ApprovalResponse recordDecision(ApprovalStage stage) {
        Optional<ApprovalStage> existing = approvalStageRepository
                .findByApplicationIdAndStageName(
                        stage.getApplicationId(), stage.getStageName());

        ApprovalStage saved;

        if (existing.isPresent()) {
            ApprovalStage current = existing.get();
            if (current.getDecision() == Decision.Approved
                    || current.getDecision() == Decision.Rejected) {
                throw new InvalidDecisionException(
                        "Decision already finalized as " + current.getDecision() +
                                " for stage: " + stage.getStageName() +
                                ". Cannot be changed.");
            }
            current.setDecision(stage.getDecision());
            current.setNotes(stage.getNotes());
            current.setApproverId(stage.getApproverId());
            current.setDecisionDate(LocalDateTime.now());
            saved = approvalStageRepository.save(current);
        } else {
            stage.setDecisionDate(LocalDateTime.now());
            saved = approvalStageRepository.save(stage);
        }

        // ── Auto-update loan application status ───────────────────────────
        if (saved.getDecision() == Decision.Approved) {
            try {
                loanApplicationClient.updateApplicationStatusInternal(
                        saved.getApplicationId(),
                        new InternalStatusUpdateRequest("APPROVED",
                                "Auto-approved based on appraisal decision"));
            } catch (Exception e) {
                // Log but don't fail — decision is already saved
                log.warn("Failed to auto-update application {} to APPROVED: {}",
                        saved.getApplicationId(), e.getMessage());
            }
        } else if (saved.getDecision() == Decision.Rejected) {
            try {
                loanApplicationClient.updateApplicationStatusInternal(
                        saved.getApplicationId(),
                        new InternalStatusUpdateRequest("REJECTED",
                                "Auto-rejected based on appraisal decision"));
            } catch (Exception e) {
                log.warn("Failed to auto-update application {} to REJECTED: {}",
                        saved.getApplicationId(), e.getMessage());
            }
        }

        return toResponse(saved);
    }

    public boolean hasApprovedDecision(Long applicationId) {
        return approvalStageRepository
                .existsByApplicationIdAndDecision(applicationId, Decision.Approved);
    }

    public List<ApprovalResponse> getStagesByApplicationId(Long applicationId) {
        return approvalStageRepository.findByApplicationId(applicationId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private ApprovalResponse toResponse(ApprovalStage stage) {
        return new ApprovalResponse(
                stage.getStageId(),
                stage.getApplicationId(),
                stage.getApproverId(),
                stage.getStageName(),
                stage.getDecision(),
                stage.getDecisionDate(),
                stage.getNotes()
        );
    }
}
