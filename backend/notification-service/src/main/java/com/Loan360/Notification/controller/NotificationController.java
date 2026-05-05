package com.Loan360.Notification.controller;

import com.Loan360.Notification.entity.Notification;
import com.Loan360.Notification.enums.ApplicationStatus;
import com.Loan360.Notification.enums.NotificationCategory;
import com.Loan360.Notification.service.NotificationService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @PostMapping
    public Notification createNotification(@RequestParam Long userId,
                                           @RequestParam String message,
                                           @RequestParam NotificationCategory category,
                                           @RequestParam ApplicationStatus status) {
        return service.createNotification(userId, message, category, status);
    }

    @GetMapping("/{userId}")
    public List<Notification> getUserNotifications(@PathVariable Long userId) {
        return service.getUserNotifications(userId);
    }

    @PutMapping("/{notificationId}/read")
    public Notification markAsRead(@PathVariable Long notificationId) {
        return service.markAsRead(notificationId);
    }
}

