package com.loancore360.notification.repository;

import com.loancore360.notification.entity.Notification;
import com.loancore360.notification.enums.NotificationCategory;
import com.loancore360.notification.enums.NotificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Spring Data JPA repository for {@link Notification}.
 *
 * <p>Extends {@link JpaSpecificationExecutor} to support dynamic filtering
 * in the admin list endpoint via {@link NotificationSpecification}.
 */
@Repository
public interface NotificationRepository
        extends JpaRepository<Notification, Long>, JpaSpecificationExecutor<Notification> {

    // ── User-facing queries ──────────────────────────────────────────────────

    Page<Notification> findByUserIdOrderByCreatedDateDesc(Long userId, Pageable pageable);

    Page<Notification> findByUserIdAndStatusOrderByCreatedDateDesc(
            Long userId, NotificationStatus status, Pageable pageable);

    Page<Notification> findByUserIdAndCategoryOrderByCreatedDateDesc(
            Long userId, NotificationCategory category, Pageable pageable);

    long countByUserIdAndStatus(Long userId, NotificationStatus status);

    // ── Bulk status update ───────────────────────────────────────────────────

    @Modifying
    @Query("""
           UPDATE Notification n
           SET    n.status   = :newStatus,
                  n.readDate = :readDate
           WHERE  n.userId   = :userId
           AND    n.status   = :currentStatus
           """)
    int bulkUpdateStatusByUserIdAndCurrentStatus(
            @Param("userId")        Long userId,
            @Param("currentStatus") NotificationStatus currentStatus,
            @Param("newStatus")     NotificationStatus newStatus,
            @Param("readDate")      LocalDateTime readDate);

    // ── Scheduler queries ────────────────────────────────────────────────────

    /**
     * Fetch expired + unarchived notifications for the cleanup job.
     */
    @Query("""
           SELECT n FROM Notification n
           WHERE  n.expiryDate < :now
           AND    n.status    != :archivedStatus
           """)
    List<Notification> findExpiredNotifications(
            @Param("now")            LocalDateTime now,
            @Param("archivedStatus") NotificationStatus archivedStatus);

    /**
     * Fetch read notifications older than a given date for archival.
     */
    @Query("""
           SELECT n FROM Notification n
           WHERE  n.status    = :readStatus
           AND    n.readDate  < :before
           """)
    List<Notification> findReadNotificationsOlderThan(
            @Param("readStatus") NotificationStatus readStatus,
            @Param("before")     LocalDateTime before);

    /**
     * Prevent duplicate scheduler-generated notifications for the same
     * reference within the same day (idempotency guard).
     */
    @Query("""
           SELECT COUNT(n) > 0 FROM Notification n
           WHERE  n.referenceId   = :referenceId
           AND    n.referenceType = :referenceType
           AND    n.category      = :category
           AND    n.createdDate  >= :since
           """)
    boolean existsByReferenceAndCategoryAfter(
            @Param("referenceId")   Long referenceId,
            @Param("referenceType") com.loancore360.notification.enums.ReferenceType referenceType,
            @Param("category")      NotificationCategory category,
            @Param("since")         LocalDateTime since);
}
