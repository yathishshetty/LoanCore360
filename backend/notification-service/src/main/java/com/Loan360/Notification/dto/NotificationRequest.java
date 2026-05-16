package com.Loan360.Notification.dto;

import com.Loan360.Notification.enums.NotificationCategory;
import jakarta.validation.constraints.NotNull;

/**
 * Inbound payload for POST /notifications/internal.
 *
 * status is intentionally a free-form String rather than an enum: the
 * downstream callers cover the loan-application lifecycle
 * (APPROVED / REJECTED / DRAFT / UNDER_REVIEW) AND loan-servicing
 * conditions (OVERDUE / NPA / RECOVERED). Forcing an enum here meant
 * the delinquency-collection-npa-service's notifyCustomer call failed
 * with a Jackson 400 every time the message tag was "NPA" or "OVERDUE".
 * String passthrough keeps the contract open to any tag the caller
 * needs to attach.
 */
public record NotificationRequest(
        @NotNull Long userId,
        @NotNull Long applicationId,
        @NotNull String message,
        @NotNull NotificationCategory category,
        @NotNull String status
) {}
