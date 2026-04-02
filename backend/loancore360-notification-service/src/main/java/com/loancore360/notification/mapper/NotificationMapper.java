package com.loancore360.notification.mapper;

import com.loancore360.notification.dto.request.NotificationRequestDTO;
import com.loancore360.notification.dto.response.NotificationResponseDTO;
import com.loancore360.notification.entity.Notification;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;
import org.mapstruct.ReportingPolicy;

import java.util.List;

/**
 * MapStruct mapper — converts between {@link Notification} and its DTOs.
 *
 * <p>Status defaults to UNREAD and createdDate is set by
 * {@code @CreationTimestamp} on the entity, so both are excluded from the
 * request-to-entity mapping.
 */
@Mapper(
    componentModel = MappingConstants.ComponentModel.SPRING,
    unmappedTargetPolicy = ReportingPolicy.IGNORE
)
public interface NotificationMapper {

    @Mapping(target = "notificationId", ignore = true)
    @Mapping(target = "status",         ignore = true)
    @Mapping(target = "createdDate",    ignore = true)
    @Mapping(target = "readDate",       ignore = true)
    Notification toEntity(NotificationRequestDTO dto);

    NotificationResponseDTO toResponseDTO(Notification entity);

    List<NotificationResponseDTO> toResponseDTOList(List<Notification> entities);
}
