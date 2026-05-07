package com.loan.appraisal_service.Service;

import com.loan.appraisal_service.client.LoanApplicationClient;
import com.loan.appraisal_service.dto.AppraisalResponse;
import com.loan.appraisal_service.dto.InternalStatusUpdateRequest;
import com.loan.appraisal_service.entity.CreditAppraisal;
import com.loan.appraisal_service.enums.RiskLevel;
import com.loan.appraisal_service.exception.AppraisalNotFoundException;
import com.loan.appraisal_service.exception.DuplicateAppraisalException;
import com.loan.appraisal_service.repository.CreditAppraisalRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
@Slf4j
public class CreditAppraisalService {

    private final CreditAppraisalRepository creditAppraisalRepository;
    private final LoanApplicationClient loanApplicationClient;
    public CreditAppraisalService(CreditAppraisalRepository creditAppraisalRepository, LoanApplicationClient loanApplicationClient) {
        this.creditAppraisalRepository = creditAppraisalRepository;
        this.loanApplicationClient = loanApplicationClient;
    }

    @Transactional
    public AppraisalResponse submitAppraisal(CreditAppraisal appraisal) {
        if (creditAppraisalRepository.findByApplicationId(appraisal.getApplicationId()).isPresent()) {
            throw new DuplicateAppraisalException(appraisal.getApplicationId());
        }
        appraisal.setAppraisedDate(LocalDate.now());
        CreditAppraisal saved = creditAppraisalRepository.save(appraisal);
        return toResponse(saved);
    }

    public AppraisalResponse getAppraisalByApplicationId(Long applicationId) {
        CreditAppraisal appraisal = creditAppraisalRepository.findByApplicationId(applicationId)
                .orElseThrow(() -> new AppraisalNotFoundException(applicationId));
        return toResponse(appraisal);
    }

    private AppraisalResponse toResponse(CreditAppraisal appraisal) {
        return new AppraisalResponse(
                appraisal.getAppraisalId(),
                appraisal.getApplicationId(),
                appraisal.getAnalystId(),
                appraisal.getScore(),
                appraisal.getRemarks(),
                appraisal.getAppraisedDate(),
                calculateRiskLevel(appraisal.getScore())
        );
    }

    private RiskLevel calculateRiskLevel(int score) {
        if (score >= 80) return RiskLevel.LOW;
        if (score >= 50) return RiskLevel.MEDIUM;
        return RiskLevel.HIGH;
    }

    @Transactional
    public AppraisalResponse triggerAppraisal(Long applicationId, Long analystId) {
        return creditAppraisalRepository.findByApplicationId(applicationId)
                .map(this::toResponse)
                .orElseGet(() -> {
                    CreditAppraisal appraisal = new CreditAppraisal();
                    appraisal.setApplicationId(applicationId);
                    appraisal.setAnalystId(analystId != null ? analystId : 0L);
                    appraisal.setScore(0);
                    appraisal.setRemarks("Pending review");
                    appraisal.setAppraisedDate(LocalDate.now());
                    CreditAppraisal saved = creditAppraisalRepository.save(appraisal);

                    // ── Callback to move application to UNDER_REVIEW ──────────
                    try {
                        loanApplicationClient.updateApplicationStatusInternal(
                                applicationId,
                                new InternalStatusUpdateRequest(
                                        "UNDER_REVIEW", "Appraisal initiated"));
                    } catch (Exception e) {
                        log.warn("Failed to move application {} to UNDER_REVIEW: {}",
                                applicationId, e.getMessage());
                    }

                    return toResponse(saved);
                });
    }
}
