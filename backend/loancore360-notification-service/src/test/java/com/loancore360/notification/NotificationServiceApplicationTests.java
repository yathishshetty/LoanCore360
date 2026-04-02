package com.loancore360.notification;

import com.loancore360.notification.dto.request.NotificationRequestDTO;
import com.loancore360.notification.dto.response.NotificationResponseDTO;
import com.loancore360.notification.entity.Notification;
import com.loancore360.notification.enums.NotificationCategory;
import com.loancore360.notification.enums.NotificationPriority;
import com.loancore360.notification.enums.NotificationStatus;
import com.loancore360.notification.enums.ReferenceType;
import com.loancore360.notification.exception.NotificationNotFoundException;
import com.loancore360.notification.mapper.NotificationMapper;
import com.loancore360.notification.repository.NotificationRepository;
import com.loancore360.notification.service.NotificationService;
import com.loancore360.notification.service.impl.NotificationServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("NotificationServiceImpl Unit Tests")
class NotificationServiceApplicationTests {

    @Mock
    private NotificationRepository notificationRepository;

    @Spy
    private NotificationMapper notificationMapper = Mappers.getMapper(NotificationMapper.class);

    @InjectMocks
    private NotificationServiceImpl notificationService;

    private NotificationRequestDTO sampleRequest;
    private Notification sampleNotification;

    @BeforeEach
    void setUp() {
        sampleRequest = NotificationRequestDTO.builder()
                .userId(101L)
                .title("EMI Due Reminder")
                .message("Your EMI of ₹5000 is due on 2024-01-15")
                .category(NotificationCategory.EMI_DUE)
                .priority(NotificationPriority.HIGH)
                .referenceId(201L)
                .referenceType(ReferenceType.REPAYMENT_SCHEDULE)
                .build();

        sampleNotification = Notification.builder()
                .notificationId(1L)
                .userId(101L)
                .title("EMI Due Reminder")
                .message("Your EMI of ₹5000 is due on 2024-01-15")
                .category(NotificationCategory.EMI_DUE)
                .status(NotificationStatus.UNREAD)
                .priority(NotificationPriority.HIGH)
                .referenceId(201L)
                .referenceType(ReferenceType.REPAYMENT_SCHEDULE)
                .createdDate(LocalDateTime.now())
                .build();
    }

    @Nested
    @DisplayName("createNotification()")
    class CreateNotification {

        @Test
        @DisplayName("should persist and return the notification")
        void createNotification_success() {
            when(notificationRepository.save(any(Notification.class))).thenReturn(sampleNotification);

            NotificationResponseDTO result = notificationService.createNotification(sampleRequest);

            assertThat(result).isNotNull();
            assertThat(result.getUserId()).isEqualTo(101L);
            assertThat(result.getCategory()).isEqualTo(NotificationCategory.EMI_DUE);
            assertThat(result.getStatus()).isEqualTo(NotificationStatus.UNREAD);
            verify(notificationRepository, times(1)).save(any(Notification.class));
        }
    }

    @Nested
    @DisplayName("getNotificationById()")
    class GetNotificationById {

        @Test
        @DisplayName("should return DTO when notification exists")
        void getById_found() {
            when(notificationRepository.findById(1L)).thenReturn(Optional.of(sampleNotification));

            NotificationResponseDTO result = notificationService.getNotificationById(1L);

            assertThat(result.getNotificationId()).isEqualTo(1L);
            assertThat(result.getTitle()).isEqualTo("EMI Due Reminder");
        }

        @Test
        @DisplayName("should throw NotificationNotFoundException when not found")
        void getById_notFound() {
            when(notificationRepository.findById(99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> notificationService.getNotificationById(99L))
                    .isInstanceOf(NotificationNotFoundException.class)
                    .hasMessageContaining("99");
        }
    }

    @Nested
    @DisplayName("markAsRead()")
    class MarkAsRead {

        @Test
        @DisplayName("should update status to READ and set readDate")
        void markAsRead_success() {
            when(notificationRepository.findById(1L)).thenReturn(Optional.of(sampleNotification));
            when(notificationRepository.save(any(Notification.class))).thenReturn(sampleNotification);

            NotificationResponseDTO result = notificationService.markAsRead(1L);

            assertThat(sampleNotification.getStatus()).isEqualTo(NotificationStatus.READ);
            assertThat(sampleNotification.getReadDate()).isNotNull();
        }

        @Test
        @DisplayName("should be idempotent — no save if already READ")
        void markAsRead_alreadyRead() {
            sampleNotification.setStatus(NotificationStatus.READ);
            sampleNotification.setReadDate(LocalDateTime.now().minusHours(1));
            when(notificationRepository.findById(1L)).thenReturn(Optional.of(sampleNotification));

            notificationService.markAsRead(1L);

            verify(notificationRepository, never()).save(any());
        }
    }

    @Nested
    @DisplayName("getNotificationsByUserId()")
    class GetByUserId {

        @Test
        @DisplayName("should return paginated notifications for user")
        void getByUserId_success() {
            Page<Notification> page = new PageImpl<>(List.of(sampleNotification));
            when(notificationRepository.findByUserIdOrderByCreatedDateDesc(eq(101L), any()))
                    .thenReturn(page);

            Page<NotificationResponseDTO> result = notificationService
                    .getNotificationsByUserId(101L, PageRequest.of(0, 10));

            assertThat(result.getContent()).hasSize(1);
            assertThat(result.getContent().get(0).getUserId()).isEqualTo(101L);
        }
    }

    @Nested
    @DisplayName("archiveOldReadNotifications()")
    class ArchiveOldRead {

        @Test
        @DisplayName("should archive all read notifications older than threshold")
        void archiveOldRead_success() {
            Notification readNotification = Notification.builder()
                    .notificationId(5L)
                    .userId(101L)
                    .status(NotificationStatus.READ)
                    .readDate(LocalDateTime.now().minusDays(40))
                    .build();

            when(notificationRepository.findReadNotificationsOlderThan(
                    eq(NotificationStatus.READ), any(LocalDateTime.class)))
                    .thenReturn(List.of(readNotification));
            when(notificationRepository.saveAll(anyList())).thenReturn(List.of(readNotification));

            int archived = notificationService.archiveOldReadNotifications(30);

            assertThat(archived).isEqualTo(1);
            assertThat(readNotification.getStatus()).isEqualTo(NotificationStatus.ARCHIVED);
        }
    }
}
