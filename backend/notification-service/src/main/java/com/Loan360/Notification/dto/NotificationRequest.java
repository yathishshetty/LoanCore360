package com.Loan360.Notification.dto;

import com.Loan360.Notification.enums.ApplicationStatus;
import com.Loan360.Notification.enums.NotificationCategory;
import jakarta.validation.constraints.NotNull;

public record NotificationRequest(
        @NotNull Long userId,
        @NotNull Long applicationId,
        @NotNull String message,
        @NotNull NotificationCategory category,
        @NotNull ApplicationStatus status
) {}