package com.loancore360.notification.service.impl;

import com.loancore360.notification.dto.request.BulkNotificationRequestDTO;
import com.loancore360.notification.dto.request.NotificationFilterRequestDTO;
import com.loancore360.notification.dto.request.NotificationRequestDTO;
import com.loancore360.notification.dto.response.NotificationResponseDTO;
import com.loancore360.notification.dto.response.UnreadCountResponseDTO;
import com.loancore360.notification.entity.Notification;
import com.loancore360.notification.enums.NotificationStatus;
import com.loancore360.notification.exception.NotificationNotFoundException;
import com.loancore360.notification.mapper.NotificationMapper;
import com.loancore360.notification.repository.NotificationRepository;
import com.loancore360.notification.repository.NotificationSpecification;
import com.loancore360.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Core implementation of {@link NotificationService}.
 *
 * <p>All write operations are transactional. Read operations use
 * {@code readOnly = true} for performance.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationMapper notificationMapper;

    // ── Create ───────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public NotificationResponseDTO createNotification(NotificationRequestDTO request) {
        log.debug("Creating notification for userId={} category={}", request.getUserId(), request.getCategory());
        Notification notification = notificationMapper.toEntity(request);
        Notification saved = notificationRepository.save(notification);
        log.info("Notification created: id={} userId={} category={}", saved.getNotificationId(),
                saved.getUserId(), saved.getCategory());
        return notificationMapper.toResponseDTO(saved);
    }

    @Override
    @Transactional
    public List<NotificationResponseDTO> createBulkNotifications(BulkNotificationRequestDTO request) {
        log.info("Bulk creating {} notifications", request.getNotifications().size());
        List<Notification> entities = request.getNotifications()
                .stream()
                .map(notificationMapper::toEntity)
                .toList();
        List<Notification> saved = notificationRepository.saveAll(entities);
        log.info("Bulk created {} notifications", saved.size());
        return notificationMapper.toResponseDTOList(saved);
    }

    // ── Read ─────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public NotificationResponseDTO getNotificationById(Long notificationId) {
        Notification notification = findOrThrow(notificationId);
        return notificationMapper.toResponseDTO(notification);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponseDTO> getNotificationsByUserId(Long userId, Pageable pageable) {
        return notificationRepository
                .findByUserIdOrderByCreatedDateDesc(userId, pageable)
                .map(notificationMapper::toResponseDTO);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponseDTO> getUnreadNotificationsByUserId(Long userId, Pageable pageable) {
        return notificationRepository
                .findByUserIdAndStatusOrderByCreatedDateDesc(userId, NotificationStatus.UNREAD, pageable)
                .map(notificationMapper::toResponseDTO);
    }

    @Override
    @Transactional(readOnly = true)
    public UnreadCountResponseDTO getUnreadCount(Long userId) {
        long count = notificationRepository.countByUserIdAndStatus(userId, NotificationStatus.UNREAD);
        return new UnreadCountResponseDTO(userId, count);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponseDTO> getAllNotifications(
            NotificationFilterRequestDTO filter, Pageable pageable) {
        return notificationRepository
                .findAll(NotificationSpecification.withFilter(filter), pageable)
                .map(notificationMapper::toResponseDTO);
    }

    // ── Status updates ────────────────────────────────────────────────────────

    @Override
    @Transactional
    public NotificationResponseDTO markAsRead(Long notificationId) {
        Notification notification = findOrThrow(notificationId);
        if (notification.getStatus() != NotificationStatus.READ) {
            notification.setStatus(NotificationStatus.READ);
            notification.setReadDate(LocalDateTime.now());
            notificationRepository.save(notification);
            log.debug("Notification {} marked as READ", notificationId);
        }
        return notificationMapper.toResponseDTO(notification);
    }

    @Override
    @Transactional
    public int markAllAsReadByUserId(Long userId) {
        int updated = notificationRepository.bulkUpdateStatusByUserIdAndCurrentStatus(
                userId,
                NotificationStatus.UNREAD,
                NotificationStatus.READ,
                LocalDateTime.now());
        log.info("Marked {} notifications as READ for userId={}", updated, userId);
        return updated;
    }

    @Override
    @Transactional
    public NotificationResponseDTO archiveNotification(Long notificationId) {
        Notification notification = findOrThrow(notificationId);
        notification.setStatus(NotificationStatus.ARCHIVED);
        notificationRepository.save(notification);
        log.debug("Notification {} archived", notificationId);
        return notificationMapper.toResponseDTO(notification);
    }

    // ── Delete ────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public void deleteNotification(Long notificationId) {
        Notification notification = findOrThrow(notificationId);
        notificationRepository.delete(notification);
        log.info("Notification {} deleted", notificationId);
    }

    // ── Scheduler-facing ─────────────────────────────────────────────────────

    @Override
    @Transactional
    public int archiveOldReadNotifications(int archiveAfterDays) {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(archiveAfterDays);
        List<Notification> old = notificationRepository
                .findReadNotificationsOlderThan(NotificationStatus.READ, cutoff);
        old.forEach(n -> n.setStatus(NotificationStatus.ARCHIVED));
        notificationRepository.saveAll(old);
        log.info("Archived {} old read notifications (cutoff={})", old.size(), cutoff);
        return old.size();
    }

    @Override
    @Transactional
    public int archiveExpiredNotifications() {
        List<Notification> expired = notificationRepository
                .findExpiredNotifications(LocalDateTime.now(), NotificationStatus.ARCHIVED);
        expired.forEach(n -> n.setStatus(NotificationStatus.ARCHIVED));
        notificationRepository.saveAll(expired);
        log.info("Archived {} expired notifications", expired.size());
        return expired.size();
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private Notification findOrThrow(Long notificationId) {
        return notificationRepository.findById(notificationId)
                .orElseThrow(() -> new NotificationNotFoundException(notificationId));
    }
}
