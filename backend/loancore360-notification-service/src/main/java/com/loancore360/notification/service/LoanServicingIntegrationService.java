package com.loancore360.notification.service;

import com.loancore360.notification.dto.request.NotificationRequestDTO;
import com.loancore360.notification.enums.NotificationCategory;
import com.loancore360.notification.enums.NotificationPriority;
import com.loancore360.notification.enums.ReferenceType;
import com.loancore360.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Integration layer between the Notification Service and the
 * Loan Servicing / Loan Account microservices (Modules 2.5 & 2.6).
 *
 * <p>The scheduler calls this service to fetch overdue / upcoming EMI data
 * and generate the appropriate notifications.
 *
 * <p><b>Phase-1 note:</b> Actual inter-service HTTP calls are stubbed with
 * defensive fallback logging. Replace the {@code fetchUpcomingEmiInstallments}
 * and {@code fetchOverdueInstallments} methods with real WebClient calls once
 * the Loan Servicing Service is deployed.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class LoanServicingIntegrationService {

    private final NotificationService notificationService;
    private final NotificationRepository notificationRepository;
    private final WebClient loanServicingWebClient;

    @Value("${loancore360.scheduler.emi-due-reminder.days-before-due:3}")
    private int daysBeforeDue;

    // ── EMI Due Reminder ─────────────────────────────────────────────────────

    /**
     * Fetches upcoming EMI installments and creates EMI_DUE notifications.
     * Idempotent: skips if a notification for the same schedule already
     * exists today.
     */
    public void generateEmiDueReminders() {
        log.info("Generating EMI_DUE reminders for installments due in {} days", daysBeforeDue);
        try {
            List<UpcomingEmiDTO> upcoming = fetchUpcomingEmiInstallments();
            int created = 0;
            for (UpcomingEmiDTO emi : upcoming) {
                if (isDuplicateToday(emi.scheduleId(), ReferenceType.REPAYMENT_SCHEDULE,
                        NotificationCategory.EMI_DUE)) {
                    log.debug("Skipping duplicate EMI_DUE for scheduleId={}", emi.scheduleId());
                    continue;
                }
                notificationService.createNotification(buildEmiDueRequest(emi));
                created++;
            }
            log.info("EMI_DUE reminders created: {}", created);
        } catch (Exception ex) {
            log.error("Failed to generate EMI_DUE reminders: {}", ex.getMessage(), ex);
        }
    }

    // ── EMI Overdue Alert ─────────────────────────────────────────────────────

    /**
     * Fetches overdue EMI installments and creates EMI_OVERDUE notifications.
     */
    public void generateEmiOverdueAlerts() {
        log.info("Generating EMI_OVERDUE alerts");
        try {
            List<OverdueEmiDTO> overdueList = fetchOverdueInstallments();
            int created = 0;
            for (OverdueEmiDTO emi : overdueList) {
                if (isDuplicateToday(emi.scheduleId(), ReferenceType.REPAYMENT_SCHEDULE,
                        NotificationCategory.EMI_OVERDUE)) {
                    log.debug("Skipping duplicate EMI_OVERDUE for scheduleId={}", emi.scheduleId());
                    continue;
                }
                notificationService.createNotification(buildEmiOverdueRequest(emi));
                created++;
            }
            log.info("EMI_OVERDUE alerts created: {}", created);
        } catch (Exception ex) {
            log.error("Failed to generate EMI_OVERDUE alerts: {}", ex.getMessage(), ex);
        }
    }

    // ── Private: HTTP calls to Loan Servicing Service ─────────────────────────

    /**
     * Calls GET /repayment-schedules/upcoming?daysAhead={n}
     * Returns a list of installments due within the configured window.
     *
     * <p>Stubbed in Phase-1. Replace body with:
     * <pre>
     *   return loanServicingWebClient.get()
     *       .uri("/repayment-schedules/upcoming?daysAhead=" + daysBeforeDue)
     *       .retrieve()
     *       .bodyToFlux(UpcomingEmiDTO.class)
     *       .collectList()
     *       .block();
     * </pre>
     */
    private List<UpcomingEmiDTO> fetchUpcomingEmiInstallments() {
        try {
            return loanServicingWebClient.get()
                    .uri("/repayment-schedules/upcoming?daysAhead=" + daysBeforeDue)
                    .retrieve()
                    .bodyToFlux(UpcomingEmiDTO.class)
                    .collectList()
                    .block();
        } catch (WebClientResponseException ex) {
            log.warn("Loan Servicing returned {}: {}. Skipping EMI due reminders.",
                    ex.getStatusCode(), ex.getMessage());
            return List.of();
        } catch (Exception ex) {
            log.warn("Loan Servicing unreachable ({}). Skipping EMI due reminders.", ex.getMessage());
            return List.of();
        }
    }

    /**
     * Calls GET /repayment-schedules/overdue
     * Returns all installments with status=OVERDUE.
     */
    private List<OverdueEmiDTO> fetchOverdueInstallments() {
        try {
            return loanServicingWebClient.get()
                    .uri("/repayment-schedules/overdue")
                    .retrieve()
                    .bodyToFlux(OverdueEmiDTO.class)
                    .collectList()
                    .block();
        } catch (WebClientResponseException ex) {
            log.warn("Loan Servicing returned {}: {}. Skipping overdue alerts.",
                    ex.getStatusCode(), ex.getMessage());
            return List.of();
        } catch (Exception ex) {
            log.warn("Loan Servicing unreachable ({}). Skipping overdue alerts.", ex.getMessage());
            return List.of();
        }
    }

    // ── Private: notification builders ───────────────────────────────────────

    private NotificationRequestDTO buildEmiDueRequest(UpcomingEmiDTO emi) {
        return NotificationRequestDTO.builder()
                .userId(emi.userId())
                .title("EMI Due Reminder")
                .message(String.format(
                        "Your EMI of ₹%.2f for loan account %s is due on %s. "
                                + "Please ensure sufficient balance.",
                        emi.totalDue(), emi.loanNumber(), emi.dueDate()))
                .category(NotificationCategory.EMI_DUE)
                .priority(NotificationPriority.HIGH)
                .referenceId(emi.scheduleId())
                .referenceType(ReferenceType.REPAYMENT_SCHEDULE)
                .expiryDate(emi.dueDate().plusDays(1).atStartOfDay())
                .build();
    }

    private NotificationRequestDTO buildEmiOverdueRequest(OverdueEmiDTO emi) {
        return NotificationRequestDTO.builder()
                .userId(emi.userId())
                .title("EMI Overdue Alert")
                .message(String.format(
                        "Your EMI of ₹%.2f for loan account %s is OVERDUE by %d day(s). "
                                + "Please pay immediately to avoid penalties.",
                        emi.totalDue(), emi.loanNumber(), emi.daysPastDue()))
                .category(NotificationCategory.EMI_OVERDUE)
                .priority(NotificationPriority.CRITICAL)
                .referenceId(emi.scheduleId())
                .referenceType(ReferenceType.REPAYMENT_SCHEDULE)
                .build();
    }

    private boolean isDuplicateToday(Long referenceId, ReferenceType referenceType,
                                     NotificationCategory category) {
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        return notificationRepository.existsByReferenceAndCategoryAfter(
                referenceId, referenceType, category, startOfDay);
    }

    // ── Inner projection records (contract with Loan Servicing Service) ───────

    /**
     * Projection received from GET /repayment-schedules/upcoming.
     * Must match the response shape of the Loan Servicing module.
     */
    public record UpcomingEmiDTO(
            Long scheduleId,
            Long loanAccountId,
            Long userId,
            String loanNumber,
            BigDecimal totalDue,
            LocalDate dueDate
    ) {}

    /**
     * Projection received from GET /repayment-schedules/overdue.
     */
    public record OverdueEmiDTO(
            Long scheduleId,
            Long loanAccountId,
            Long userId,
            String loanNumber,
            BigDecimal totalDue,
            int daysPastDue
    ) {}
}
