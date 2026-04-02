package com.loancore360.notification.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * Lightweight DTO for the unread-count badge on the frontend notification bell.
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class UnreadCountResponseDTO {

    private Long userId;
    private long unreadCount;
}
