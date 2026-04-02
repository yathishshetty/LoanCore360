package com.loancore360.notification.entity;

import com.loancore360.notification.enums.NotificationCategory;
import com.loancore360.notification.enums.NotificationPriority;
import com.loancore360.notification.enums.NotificationStatus;
import com.loancore360.notification.enums.ReferenceType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Persistent notification record aligned with SRS Section 4.10.
 *
 * <p>Column naming follows the SRS entity definition:
 * {@code NotificationID, UserID, Message, Category, Status, CreatedDate}.
 * Additional columns (title, priority, referenceId, referenceType, readDate,
 * expiryDate) are additive extensions that do NOT break the SRS contract.
 */
@Entity
@Table(
    name = "notifications",
    indexes = {
        @Index(name = "idx_notification_user_id",      columnList = "user_id"),
        @Index(name = "idx_notification_status",       columnList = "status"),
        @Index(name = "idx_notification_category",     columnList = "category"),
        @Index(name = "idx_notification_created_date", columnList = "created_date"),
        @Index(name = "idx_notification_reference",    columnList = "reference_id, reference_type")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "notification_id")
    private Long notificationId;

    /** FK → User.UserID (Module 2.1). Stored as a plain Long; no FK constraint
     *  to avoid cross-service coupling. */
    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "title", nullable = false, length = 255)
    private String title;

    @Column(name = "message", nullable = false, length = 2000)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false, length = 30)
    private NotificationCategory category;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private NotificationStatus status = NotificationStatus.UNREAD;

    @Enumerated(EnumType.STRING)
    @Column(name = "priority", nullable = false, length = 20)
    @Builder.Default
    private NotificationPriority priority = NotificationPriority.MEDIUM;

    /**
     * The primary key of the originating record in the referenced module.
     * E.g. LoanAccount.loanAccountId, LoanApplication.applicationId.
     */
    @Column(name = "reference_id")
    private Long referenceId;

    @Enumerated(EnumType.STRING)
    @Column(name = "reference_type", length = 30)
    private ReferenceType referenceType;

    @CreationTimestamp
    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;

    @Column(name = "read_date")
    private LocalDateTime readDate;

    /** Optional TTL — scheduler will archive notifications past this date. */
    @Column(name = "expiry_date")
    private LocalDateTime expiryDate;
}
