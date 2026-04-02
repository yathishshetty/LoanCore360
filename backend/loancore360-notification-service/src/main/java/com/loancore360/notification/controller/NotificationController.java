package com.loancore360.notification.controller;

import com.loancore360.notification.dto.request.BulkNotificationRequestDTO;
import com.loancore360.notification.dto.request.NotificationFilterRequestDTO;
import com.loancore360.notification.dto.request.NotificationRequestDTO;
import com.loancore360.notification.dto.response.ApiResponse;
import com.loancore360.notification.dto.response.NotificationResponseDTO;
import com.loancore360.notification.dto.response.PagedApiResponse;
import com.loancore360.notification.dto.response.UnreadCountResponseDTO;
import com.loancore360.notification.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST controller for Module 2.10 – Notifications & Alerts.
 *
 * <p>Base path: {@code /api/v1/notifications}
 *
 * <p>Role-based access:
 * <ul>
 *   <li>ADMIN  — full access (list all, filter, delete)</li>
 *   <li>Other roles — can only access their own notifications</li>
 *   <li>Service-to-service calls (e.g. approval module) — POST endpoints</li>
 * </ul>
 */
@Slf4j
@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications & Alerts", description = "Module 2.10 — LoanCore360 Notification Service")
public class NotificationController {

    private final NotificationService notificationService;

    // ─────────────────────────────────────────────────────────────────────────
    // CREATE
    // ─────────────────────────────────────────────────────────────────────────

    @PostMapping
    @Operation(
        summary = "Create a notification",
        description = "Called by other LoanCore360 modules (approval, servicing, collections) "
                    + "to publish a notification for a specific user."
    )
    public ResponseEntity<ApiResponse<NotificationResponseDTO>> createNotification(
            @Valid @RequestBody NotificationRequestDTO request) {
        log.debug("POST /notifications — userId={} category={}", request.getUserId(), request.getCategory());
        NotificationResponseDTO response = notificationService.createNotification(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created(response));
    }

    @PostMapping("/bulk")
    @Operation(
        summary = "Create notifications in bulk",
        description = "Used by the scheduler and admin broadcasts. Max 500 per request."
    )
    public ResponseEntity<ApiResponse<List<NotificationResponseDTO>>> createBulkNotifications(
            @Valid @RequestBody BulkNotificationRequestDTO request) {
        log.info("POST /notifications/bulk — count={}", request.getNotifications().size());
        List<NotificationResponseDTO> response = notificationService.createBulkNotifications(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.<List<NotificationResponseDTO>>builder()
                        .success(true)
                        .statusCode(201)
                        .message(response.size() + " notifications created")
                        .data(response)
                        .build());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // READ — User-facing
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/{notificationId}")
    @Operation(summary = "Get a notification by ID")
    public ResponseEntity<ApiResponse<NotificationResponseDTO>> getNotificationById(
            @PathVariable Long notificationId) {
        return ResponseEntity.ok(ApiResponse.ok(notificationService.getNotificationById(notificationId)));
    }

    @GetMapping("/users/{userId}")
    @Operation(summary = "Get all notifications for a user (paginated)")
    public ResponseEntity<PagedApiResponse<NotificationResponseDTO>> getNotificationsByUser(
            @PathVariable Long userId,
            @Parameter(description = "Page number (0-based)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size")             @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdDate").descending());
        Page<NotificationResponseDTO> result = notificationService.getNotificationsByUserId(userId, pageable);
        return ResponseEntity.ok(PagedApiResponse.of(result, "Notifications retrieved"));
    }

    @GetMapping("/users/{userId}/unread")
    @Operation(summary = "Get unread notifications for a user (paginated)")
    public ResponseEntity<PagedApiResponse<NotificationResponseDTO>> getUnreadNotifications(
            @PathVariable Long userId,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdDate").descending());
        Page<NotificationResponseDTO> result =
                notificationService.getUnreadNotificationsByUserId(userId, pageable);
        return ResponseEntity.ok(PagedApiResponse.of(result, "Unread notifications retrieved"));
    }

    @GetMapping("/users/{userId}/unread-count")
    @Operation(summary = "Get unread notification count — drives the bell badge on the UI")
    public ResponseEntity<ApiResponse<UnreadCountResponseDTO>> getUnreadCount(
            @PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.ok(notificationService.getUnreadCount(userId)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // READ — Admin
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
        summary = "List all notifications with optional filters (Admin only)",
        description = "Supports filtering by userId, category, status, from/to date range."
    )
    public ResponseEntity<PagedApiResponse<NotificationResponseDTO>> getAllNotifications(
            NotificationFilterRequestDTO filter,
            @RequestParam(defaultValue = "0")            int page,
            @RequestParam(defaultValue = "20")           int size,
            @RequestParam(defaultValue = "createdDate")  String sortBy,
            @RequestParam(defaultValue = "DESC")         String sortDir) {
        Sort sort = sortDir.equalsIgnoreCase("ASC")
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<NotificationResponseDTO> result = notificationService.getAllNotifications(filter, pageable);
        return ResponseEntity.ok(PagedApiResponse.of(result, "Notifications retrieved"));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // STATUS UPDATES
    // ─────────────────────────────────────────────────────────────────────────

    @PutMapping("/{notificationId}/read")
    @Operation(summary = "Mark a single notification as read")
    public ResponseEntity<ApiResponse<NotificationResponseDTO>> markAsRead(
            @PathVariable Long notificationId) {
        return ResponseEntity.ok(ApiResponse.ok("Notification marked as read",
                notificationService.markAsRead(notificationId)));
    }

    @PutMapping("/users/{userId}/read-all")
    @Operation(summary = "Mark all unread notifications as read for a user")
    public ResponseEntity<ApiResponse<Map<String, Integer>>> markAllAsRead(
            @PathVariable Long userId) {
        int updated = notificationService.markAllAsReadByUserId(userId);
        return ResponseEntity.ok(ApiResponse.ok(
                updated + " notification(s) marked as read",
                Map.of("updatedCount", updated)));
    }

    @PutMapping("/{notificationId}/archive")
    @Operation(summary = "Archive a notification")
    public ResponseEntity<ApiResponse<NotificationResponseDTO>> archiveNotification(
            @PathVariable Long notificationId) {
        return ResponseEntity.ok(ApiResponse.ok("Notification archived",
                notificationService.archiveNotification(notificationId)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // DELETE
    // ─────────────────────────────────────────────────────────────────────────

    @DeleteMapping("/{notificationId}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Permanently delete a notification (Admin only)")
    public ResponseEntity<ApiResponse<Void>> deleteNotification(
            @PathVariable Long notificationId) {
        notificationService.deleteNotification(notificationId);
        return ResponseEntity.ok(ApiResponse.ok("Notification deleted", null));
    }
}
