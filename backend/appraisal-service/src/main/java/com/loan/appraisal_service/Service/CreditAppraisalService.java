package com.loan.appraisal_service.Service;

import com.loan.appraisal_service.dto.AppraisalResponse;
import com.loan.appraisal_service.dto.InternalStatusUpdateRequest;
import com.loan.appraisal_service.entity.CreditAppraisal;
import com.loan.appraisal_service.enums.RiskLevel;
import com.loan.appraisal_service.exception.AppraisalNotFoundException;
import com.loan.appraisal_service.exception.DuplicateAppraisalException;
import com.loan.appraisal_service.repository.CreditAppraisalRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;

@Service
@Slf4j
public class CreditAppraisalService {

    private final CreditAppraisalRepository creditAppraisalRepository;
    private final RestClient restClient;
    private final LoadBalancerClient loadBalancerClient;

    public CreditAppraisalService(CreditAppraisalRepository creditAppraisalRepository,
                                  RestClient restClient,
                                  LoadBalancerClient loadBalancerClient) {
        this.creditAppraisalRepository = creditAppraisalRepository;
        this.restClient = restClient;
        this.loadBalancerClient = loadBalancerClient;
    }

    private String resolveBaseUrl(String serviceId) {
        ServiceInstance instance = loadBalancerClient.choose(serviceId);
        if (instance == null) throw new IllegalStateException("No instance for: " + serviceId);
        return instance.getUri().toString();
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

                    try {
                        String baseUrl = resolveBaseUrl("loancore360-m22");
                        restClient.patch()
                                .uri(baseUrl + "/api/v1/applications/internal/" + applicationId + "/status")
                                .header("X-User-Id", "0")
                                .header("X-Role", "ADMIN")
                                .header("X-Username", "appraisal-service")
                                .body(new InternalStatusUpdateRequest("UNDER_REVIEW", "Appraisal initiated"))
                                .retrieve()
                                .toBodilessEntity();
                        log.info("Application {} moved to UNDER_REVIEW", applicationId);
                    } catch (Exception e) {
                        log.warn("Failed to move application {} to UNDER_REVIEW: {}",
                                applicationId, e.getMessage());
                    }

                    return toResponse(saved);
                });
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