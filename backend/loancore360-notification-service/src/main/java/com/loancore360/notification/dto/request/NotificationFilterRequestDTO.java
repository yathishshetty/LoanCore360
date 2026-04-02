package com.loancore360.notification.dto.request;

import com.loancore360.notification.enums.NotificationCategory;
import com.loancore360.notification.enums.NotificationStatus;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDateTime;

/**
 * Query-filter DTO used by the admin list-all endpoint.
 * All fields are optional — null means "no filter on this field".
 */
@Getter
@Setter
@NoArgsConstructor
public class NotificationFilterRequestDTO {

    private Long userId;
    private NotificationCategory category;
    private NotificationStatus status;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private LocalDateTime from;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private LocalDateTime to;
}
