package com.loan.appraisal_service.Service;

import com.loan.appraisal_service.dto.ApprovalResponse;
import com.loan.appraisal_service.entity.ApprovalStage;
import com.loan.appraisal_service.enums.Decision;
import com.loan.appraisal_service.exception.InvalidDecisionException;
import com.loan.appraisal_service.repository.ApprovalStageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ApprovalStageService {

    private final ApprovalStageRepository approvalStageRepository;

    public ApprovalStageService(ApprovalStageRepository approvalStageRepository) {
        this.approvalStageRepository = approvalStageRepository;
    }

    @Transactional
    public ApprovalResponse recordDecision(ApprovalStage stage) {
        Optional<ApprovalStage> existing = approvalStageRepository
                .findByApplicationIdAndStageName(stage.getApplicationId(), stage.getStageName());

        if (existing.isPresent()) {
            ApprovalStage current = existing.get();
            if (current.getDecision() == Decision.Approved || current.getDecision() == Decision.Rejected) {
                throw new InvalidDecisionException(
                        "Decision already finalized as " + current.getDecision() +
                        " for stage: " + stage.getStageName() +
                        ". Cannot be changed.");
            }
            current.setDecision(stage.getDecision());
            current.setNotes(stage.getNotes());
            current.setApproverId(stage.getApproverId());
            current.setDecisionDate(LocalDateTime.now());
            return toResponse(approvalStageRepository.save(current));
        }

        stage.setDecisionDate(LocalDateTime.now());
        return toResponse(approvalStageRepository.save(stage));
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
