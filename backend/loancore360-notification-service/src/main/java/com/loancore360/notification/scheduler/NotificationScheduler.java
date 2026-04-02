package com.loancore360.notification.scheduler;

import com.loancore360.notification.service.LoanServicingIntegrationService;
import com.loancore360.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Scheduled tasks for the Notification Service.
 *
 * <p>All jobs are conditional — set the corresponding
 * {@code loancore360.scheduler.*.enabled=false} to disable in a specific environment.
 *
 * <table>
 *   <tr><th>Job</th><th>Default cron</th><th>Purpose</th></tr>
 *   <tr><td>emiDueReminder</td><td>08:00 daily</td>
 *       <td>Remind customers of upcoming EMIs (D-3)</td></tr>
 *   <tr><td>emiOverdueAlert</td><td>08:30 daily</td>
 *       <td>Alert customers and officers for overdue EMIs</td></tr>
 *   <tr><td>notificationCleanup</td><td>02:00 every Sunday</td>
 *       <td>Archive old read/expired notifications</td></tr>
 * </table>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationScheduler {

    private final LoanServicingIntegrationService loanServicingIntegrationService;
    private final NotificationService notificationService;

    @Value("${loancore360.scheduler.notification-cleanup.archive-after-days:30}")
    private int archiveAfterDays;

    // ── EMI Due Reminder ─────────────────────────────────────────────────────

    /**
     * Fires daily at 08:00.
     * Fetches upcoming installments from the Loan Servicing Service
     * and creates EMI_DUE notifications for each borrower.
     */
    @Scheduled(cron = "${loancore360.scheduler.emi-due-reminder.cron:0 0 8 * * ?}",
               zone = "Asia/Kolkata")
    @ConditionalOnProperty(
        name = "loancore360.scheduler.emi-due-reminder.enabled",
        havingValue = "true", matchIfMissing = true)
    public void runEmiDueReminder() {
        log.info("[SCHEDULER] EMI Due Reminder job started");
        try {
            loanServicingIntegrationService.generateEmiDueReminders();
        } catch (Exception ex) {
            log.error("[SCHEDULER] EMI Due Reminder job failed: {}", ex.getMessage(), ex);
        }
        log.info("[SCHEDULER] EMI Due Reminder job completed");
    }

    // ── EMI Overdue Alert ─────────────────────────────────────────────────────

    /**
     * Fires daily at 08:30.
     * Fetches overdue installments and creates EMI_OVERDUE notifications.
     */
    @Scheduled(cron = "${loancore360.scheduler.emi-overdue-alert.cron:0 30 8 * * ?}",
               zone = "Asia/Kolkata")
    @ConditionalOnProperty(
        name = "loancore360.scheduler.emi-overdue-alert.enabled",
        havingValue = "true", matchIfMissing = true)
    public void runEmiOverdueAlert() {
        log.info("[SCHEDULER] EMI Overdue Alert job started");
        try {
            loanServicingIntegrationService.generateEmiOverdueAlerts();
        } catch (Exception ex) {
            log.error("[SCHEDULER] EMI Overdue Alert job failed: {}", ex.getMessage(), ex);
        }
        log.info("[SCHEDULER] EMI Overdue Alert job completed");
    }

    // ── Notification Cleanup ──────────────────────────────────────────────────

    /**
     * Fires every Sunday at 02:00.
     * Archives (1) read notifications older than the configured retention period,
     * and (2) notifications whose expiryDate has passed.
     */
    @Scheduled(cron = "${loancore360.scheduler.notification-cleanup.cron:0 0 2 ? * SUN}",
               zone = "Asia/Kolkata")
    @ConditionalOnProperty(
        name = "loancore360.scheduler.notification-cleanup.enabled",
        havingValue = "true", matchIfMissing = true)
    public void runNotificationCleanup() {
        log.info("[SCHEDULER] Notification Cleanup job started");
        try {
            int archived1 = notificationService.archiveOldReadNotifications(archiveAfterDays);
            int archived2 = notificationService.archiveExpiredNotifications();
            log.info("[SCHEDULER] Cleanup complete — archived by age: {}, by expiry: {}",
                    archived1, archived2);
        } catch (Exception ex) {
            log.error("[SCHEDULER] Notification Cleanup job failed: {}", ex.getMessage(), ex);
        }
        log.info("[SCHEDULER] Notification Cleanup job completed");
    }
}
