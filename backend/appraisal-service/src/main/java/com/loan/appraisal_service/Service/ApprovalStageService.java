package com.loan.appraisal_service.Service;

import com.loan.appraisal_service.client.NotificationClient;
import com.loan.appraisal_service.dto.ApprovalResponse;
import com.loan.appraisal_service.dto.InternalStatusUpdateRequest;
import com.loan.appraisal_service.dto.NotificationRequest;
import com.loan.appraisal_service.entity.ApprovalStage;
import com.loan.appraisal_service.enums.Decision;
import com.loan.appraisal_service.exception.InvalidDecisionException;
import com.loan.appraisal_service.repository.ApprovalStageRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Slf4j
public class ApprovalStageService {

    private final ApprovalStageRepository approvalStageRepository;
    private final RestClient restClient;
    private final LoadBalancerClient loadBalancerClient;
    private final NotificationClient notificationClient;

    public ApprovalStageService(ApprovalStageRepository approvalStageRepository,
                                RestClient restClient,
                                LoadBalancerClient loadBalancerClient,
                                NotificationClient notificationClient) {
        this.approvalStageRepository = approvalStageRepository;
        this.restClient = restClient;
        this.loadBalancerClient = loadBalancerClient;
        this.notificationClient = notificationClient;
    }

    private String resolveBaseUrl(String serviceId) {
        ServiceInstance instance = loadBalancerClient.choose(serviceId);
        if (instance == null) throw new IllegalStateException("No instance for: " + serviceId);
        return instance.getUri().toString();
    }

    private Long fetchCustomerUserId(Long applicationId) {
        try {
            String baseUrl = resolveBaseUrl("loancore360-m22");
            return restClient.get()
                    .uri(baseUrl + "/api/v1/applications/internal/"
                            + applicationId + "/customer-user-id")
                    .header("X-User-Id", "0")
                    .header("X-Role", "ADMIN")
                    .header("X-Username", "appraisal-service")
                    .retrieve()
                    .body(Long.class);
        } catch (Exception e) {
            log.warn("Failed to fetch customer userId for application {}: {}",
                    applicationId, e.getMessage());
            return null;
        }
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

        if (saved.getDecision() == Decision.Approved) {
            try {
                String baseUrl = resolveBaseUrl("loancore360-m22");
                restClient.patch()
                        .uri(baseUrl + "/api/v1/applications/internal/"
                                + saved.getApplicationId() + "/status")
                        .header("X-User-Id", "0")
                        .header("X-Role", "ADMIN")
                        .header("X-Username", "appraisal-service")
                        .body(new InternalStatusUpdateRequest("APPROVED",
                                "Auto-approved based on appraisal decision"))
                        .retrieve()
                        .toBodilessEntity();
                log.info("Application {} moved to APPROVED", saved.getApplicationId());
            } catch (Exception e) {
                log.warn("Failed to auto-update application {} to APPROVED: {}",
                        saved.getApplicationId(), e.getMessage());
            }
            try {
                Long customerUserId = fetchCustomerUserId(saved.getApplicationId());
                if (customerUserId != null) {
                    notificationClient.sendNotification(new NotificationRequest(
                            customerUserId,
                            saved.getApplicationId(),
                            "Your loan application #" + saved.getApplicationId()
                                    + " has been approved by the branch officer.",
                            "APPROVAL",
                            "APPROVED"
                    ));
                }
            } catch (Exception e) {
                log.warn("Notification failed for approval decision: {}", e.getMessage());
            }

        } else if (saved.getDecision() == Decision.SentBack) {
            // "Return for More Info" — flip the application back to DRAFT so
            // ownership returns to the customer. loan-app-mngmt-service's
            // updateApplicationStatusInternal handles the customer notification
            // (with the approver's remarks attached), so we don't duplicate it.
            try {
                String baseUrl = resolveBaseUrl("loancore360-m22");
                restClient.patch()
                        .uri(baseUrl + "/api/v1/applications/internal/"
                                + saved.getApplicationId() + "/status")
                        .header("X-User-Id", "0")
                        .header("X-Role", "ADMIN")
                        .header("X-Username", "appraisal-service")
                        .body(new InternalStatusUpdateRequest("DRAFT",
                                (saved.getNotes() != null && !saved.getNotes().isBlank())
                                    ? saved.getNotes()
                                    : "Please review and resubmit with additional info."))
                        .retrieve()
                        .toBodilessEntity();
                log.info("Application {} moved back to DRAFT (returned for more info)",
                        saved.getApplicationId());
            } catch (Exception e) {
                log.warn("Failed to move application {} back to DRAFT: {}",
                        saved.getApplicationId(), e.getMessage());
            }

        } else if (saved.getDecision() == Decision.Rejected) {
            try {
                String baseUrl = resolveBaseUrl("loancore360-m22");
                restClient.patch()
                        .uri(baseUrl + "/api/v1/applications/internal/"
                                + saved.getApplicationId() + "/status")
                        .header("X-User-Id", "0")
                        .header("X-Role", "ADMIN")
                        .header("X-Username", "appraisal-service")
                        .body(new InternalStatusUpdateRequest("REJECTED",
                                "Auto-rejected based on appraisal decision"))
                        .retrieve()
                        .toBodilessEntity();
                log.info("Application {} moved to REJECTED", saved.getApplicationId());
            } catch (Exception e) {
                log.warn("Failed to auto-update application {} to REJECTED: {}",
                        saved.getApplicationId(), e.getMessage());
            }
            try {
                Long customerUserId = fetchCustomerUserId(saved.getApplicationId());
                if (customerUserId != null) {
                    notificationClient.sendNotification(new NotificationRequest(
                            customerUserId,
                            saved.getApplicationId(),
                            "Your loan application #" + saved.getApplicationId()
                                    + " has been rejected by the branch officer.",
                            "APPROVAL",
                            "REJECTED"
                    ));
                }
            } catch (Exception e) {
                log.warn("Notification failed for rejection decision: {}", e.getMessage());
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