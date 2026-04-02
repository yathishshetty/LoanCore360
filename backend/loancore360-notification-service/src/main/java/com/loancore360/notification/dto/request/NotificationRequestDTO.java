package com.loancore360.notification.dto.request;

import com.loancore360.notification.enums.NotificationCategory;
import com.loancore360.notification.enums.NotificationPriority;
import com.loancore360.notification.enums.ReferenceType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Inbound payload for creating a single notification.
 * Consumed both by the REST API (other modules) and internally by the scheduler.
 */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationRequestDTO {

    @NotNull(message = "userId is required")
    @Positive(message = "userId must be a positive number")
    private Long userId;

    @NotBlank(message = "title is required")
    @Size(max = 255, message = "title must not exceed 255 characters")
    private String title;

    @NotBlank(message = "message is required")
    @Size(max = 2000, message = "message must not exceed 2000 characters")
    private String message;

    @NotNull(message = "category is required")
    private NotificationCategory category;

    /** Defaults to MEDIUM when not supplied. */
    @Builder.Default
    private NotificationPriority priority = NotificationPriority.MEDIUM;

    /** ID of the originating domain object (e.g. loanAccountId). */
    private Long referenceId;

    /** Type of the originating domain object. */
    private ReferenceType referenceType;

    /** Optional TTL. If null the scheduler uses the global archive-after-days config. */
    private LocalDateTime expiryDate;
}
