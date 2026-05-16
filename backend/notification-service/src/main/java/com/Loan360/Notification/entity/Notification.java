package com.Loan360.Notification.entity;

import com.Loan360.Notification.enums.NotificationCategory;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Getter
@Setter
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long notificationId;

    private Long userId;
    private Long applicationId;
    private String message;

    @Enumerated(EnumType.STRING)
    private NotificationCategory category;

    // Stored as VARCHAR. Holds whatever status tag the upstream caller
    // passed - loan-application lifecycle (APPROVED/REJECTED/DRAFT/...) or
    // loan-servicing tag (OVERDUE/NPA/...). String, not enum, so we don't
    // 400 on new tags.
    private String status;

    private boolean readStatus = false;
    private LocalDateTime createdAt = LocalDateTime.now();
}
