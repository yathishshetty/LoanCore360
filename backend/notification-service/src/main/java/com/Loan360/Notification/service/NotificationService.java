package com.Loan360.Notification.service;


import com.Loan360.Notification.entity.Notification;
import com.Loan360.Notification.enums.ApplicationStatus;
import com.Loan360.Notification.enums.NotificationCategory;
import com.Loan360.Notification.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class NotificationService {
        private final NotificationRepository repository;

        public NotificationService(NotificationRepository repository) {
            this.repository = repository;
        }

    public Notification createNotification(Long userId, String message,
                                           NotificationCategory category,
                                           ApplicationStatus status) {
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setMessage(message);
        notification.setCategory(category);
        notification.setStatus(status);
        return repository.save(notification);
    }

        public List<Notification> getUserNotifications(Long userId) {
            return repository.findByUserId(userId);
        }

        public Notification markAsRead(Long notificationId) {
            Notification notification = repository.findById(notificationId)
                    .orElseThrow(() -> new RuntimeException("Notification not found"));
            notification.setReadStatus(true);
            return repository.save(notification);
        }
    }


