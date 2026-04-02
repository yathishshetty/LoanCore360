package com.loancore360.notification.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Payload for creating multiple notifications in a single request.
 * Used by the scheduler and by upstream modules that need to fan-out
 * one event to many users (e.g. an admin broadcast).
 */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BulkNotificationRequestDTO {

    @NotEmpty(message = "notifications list must not be empty")
    @Size(max = 500, message = "bulk create is limited to 500 notifications per request")
    @Valid
    private List<NotificationRequestDTO> notifications;
}
