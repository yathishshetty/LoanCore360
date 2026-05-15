package com.loan.appraisal_service.Service;

import com.loan.appraisal_service.dto.ApprovalResponse;
import com.loan.appraisal_service.dto.InternalStatusUpdateRequest;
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
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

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

    public ApprovalStageService(ApprovalStageRepository approvalStageRepository,
                                RestClient restClient,
                                LoadBalancerClient loadBalancerClient) {
        this.approvalStageRepository = approvalStageRepository;
        this.restClient = restClient;
        this.loadBalancerClient = loadBalancerClient;
    }

    private String resolveBaseUrl(String serviceId) {
        ServiceInstance instance = loadBalancerClient.choose(serviceId);
        if (instance == null) throw new IllegalStateException("No instance for: " + serviceId);
        return instance.getUri().toString();
    }

    /**
     * Reads the JWT off the inbound request so we can forward it on any
     * outbound RestClient call. Returns null when no servlet request is in
     * scope (e.g. an async or scheduled task) - callers should fall back
     * gracefully in that case.
     */
    private String currentBearerToken() {
        ServletRequestAttributes attrs =
                (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attrs == null) return null;
        String h = attrs.getRequest().getHeader("Authorization");
        return (h != null && !h.isBlank()) ? h : null;
    }

    /**
     * Calls loan-app-mngmt-service's internal status-update endpoint with the
     * caller's JWT forwarded. The downstream's GatewayHeaderFilter parses the
     * token and reconstructs the SecurityContext as the original user - which
     * is essential so the downstream notification (also a service-to-service
     * Feign hop) carries the same identity and isn't 401'd by
     * notification-service.
     */
    private void patchInternalStatus(Long applicationId, String status, String remarks) {
        String baseUrl = resolveBaseUrl("loancore360-m22");
        String bearer = currentBearerToken();
        var spec = restClient.patch()
                .uri(baseUrl + "/api/v1/applications/internal/"
                        + applicationId + "/status");
        if (bearer != null) spec = spec.header("Authorization", bearer);
        spec.body(new InternalStatusUpdateRequest(status, remarks))
                .retrieve()
                .toBodilessEntity();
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

        // For every terminal decision (Approved / Rejected / SentBack) we just
        // flip the loan application's status through loan-app-mngmt-service's
        // internal endpoint. That service is the single source of truth for
        // status-change notifications to the customer - it picks the right
        // message per status (APPROVED / REJECTED / DRAFT) and includes the
        // approver's remarks where relevant. We do NOT send a parallel
        // notification from here; that's what caused the duplicate
        // "approved by the branch officer" message in the bell.
        if (saved.getDecision() == Decision.Approved) {
            try {
                String reason = (saved.getNotes() != null && !saved.getNotes().isBlank())
                        ? saved.getNotes()
                        : "Approved by credit approver";
                patchInternalStatus(saved.getApplicationId(), "APPROVED", reason);
                log.info("Application {} moved to APPROVED", saved.getApplicationId());
            } catch (Exception e) {
                log.warn("Failed to auto-update application {} to APPROVED: {}",
                        saved.getApplicationId(), e.getMessage());
            }

        } else if (saved.getDecision() == Decision.SentBack) {
            // "Return for More Info" → DRAFT; ownership returns to the customer.
            try {
                String reason = (saved.getNotes() != null && !saved.getNotes().isBlank())
                        ? saved.getNotes()
                        : "Please review and resubmit with additional info.";
                patchInternalStatus(saved.getApplicationId(), "DRAFT", reason);
                log.info("Application {} moved back to DRAFT (returned for more info)",
                        saved.getApplicationId());
            } catch (Exception e) {
                log.warn("Failed to move application {} back to DRAFT: {}",
                        saved.getApplicationId(), e.getMessage());
            }

        } else if (saved.getDecision() == Decision.Rejected) {
            try {
                String reason = (saved.getNotes() != null && !saved.getNotes().isBlank())
                        ? saved.getNotes()
                        : "Rejected by credit approver";
                patchInternalStatus(saved.getApplicationId(), "REJECTED", reason);
                log.info("Application {} moved to REJECTED", saved.getApplicationId());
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