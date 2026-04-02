package com.loancore360.notification.dto.response;

import com.loancore360.notification.enums.NotificationCategory;
import com.loancore360.notification.enums.NotificationPriority;
import com.loancore360.notification.enums.NotificationStatus;
import com.loancore360.notification.enums.ReferenceType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Read-only DTO returned to API consumers.
 * All entity internals are exposed as-is; no sensitive fields.
 */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponseDTO {

    private Long notificationId;
    private Long userId;
    private String title;
    private String message;
    private NotificationCategory category;
    private NotificationStatus status;
    private NotificationPriority priority;
    private Long referenceId;
    private ReferenceType referenceType;
    private LocalDateTime createdDate;
    private LocalDateTime readDate;
    private LocalDateTime expiryDate;
}
