package com.loancore360.notification.service;

import com.loancore360.notification.dto.request.BulkNotificationRequestDTO;
import com.loancore360.notification.dto.request.NotificationFilterRequestDTO;
import com.loancore360.notification.dto.request.NotificationRequestDTO;
import com.loancore360.notification.dto.response.NotificationResponseDTO;
import com.loancore360.notification.dto.response.UnreadCountResponseDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

/**
 * Contract for Notification Service operations.
 * All other LoanCore360 modules interact with this service via its REST API,
 * which delegates to this interface.
 */
public interface NotificationService {

    // ── Create ───────────────────────────────────────────────────────────────

    NotificationResponseDTO createNotification(NotificationRequestDTO request);

    List<NotificationResponseDTO> createBulkNotifications(BulkNotificationRequestDTO request);

    // ── Read ─────────────────────────────────────────────────────────────────

    NotificationResponseDTO getNotificationById(Long notificationId);

    Page<NotificationResponseDTO> getNotificationsByUserId(Long userId, Pageable pageable);

    Page<NotificationResponseDTO> getUnreadNotificationsByUserId(Long userId, Pageable pageable);

    UnreadCountResponseDTO getUnreadCount(Long userId);

    Page<NotificationResponseDTO> getAllNotifications(
            NotificationFilterRequestDTO filter, Pageable pageable);

    // ── Status updates ────────────────────────────────────────────────────────

    NotificationResponseDTO markAsRead(Long notificationId);

    int markAllAsReadByUserId(Long userId);

    NotificationResponseDTO archiveNotification(Long notificationId);

    // ── Delete ────────────────────────────────────────────────────────────────

    void deleteNotification(Long notificationId);

    // ── Scheduler-facing ─────────────────────────────────────────────────────

    /**
     * Archives all read notifications older than {@code archiveAfterDays} days.
     * Called by {@link com.loancore360.notification.scheduler.NotificationScheduler}.
     *
     * @return number of records archived
     */
    int archiveOldReadNotifications(int archiveAfterDays);

    /**
     * Archives all notifications whose {@code expiryDate} has passed.
     *
     * @return number of records archived
     */
    int archiveExpiredNotifications();
}
