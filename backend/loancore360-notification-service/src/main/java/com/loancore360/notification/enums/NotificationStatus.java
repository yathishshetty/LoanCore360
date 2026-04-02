package com.loancore360.notification.enums;

/**
 * Lifecycle status of a {@code Notification} record.
 *
 * <ul>
 *   <li>{@link #UNREAD}   – created, not yet viewed by the recipient</li>
 *   <li>{@link #READ}     – viewed / acknowledged by the recipient</li>
 *   <li>{@link #ARCHIVED} – soft-archived after retention period (still queryable)</li>
 * </ul>
 */
public enum NotificationStatus {
    UNREAD,
    READ,
    ARCHIVED
}
