package com.loan.appraisal_service.Service;

import com.loan.appraisal_service.dto.AppraisalResponse;
import com.loan.appraisal_service.entity.CreditAppraisal;
import com.loan.appraisal_service.enums.RiskLevel;
import com.loan.appraisal_service.exception.AppraisalNotFoundException;
import com.loan.appraisal_service.exception.DuplicateAppraisalException;
import com.loan.appraisal_service.repository.CreditAppraisalRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
public class CreditAppraisalService {

    private final CreditAppraisalRepository creditAppraisalRepository;

    public CreditAppraisalService(CreditAppraisalRepository creditAppraisalRepository) {
        this.creditAppraisalRepository = creditAppraisalRepository;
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
}
