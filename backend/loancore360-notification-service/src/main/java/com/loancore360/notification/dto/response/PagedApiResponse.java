package com.loancore360.notification.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.data.domain.Page;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Paginated variant of {@link ApiResponse}.
 * Wraps a Spring {@link Page} result with meta-data for the frontend.
 */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PagedApiResponse<T> {

    private boolean success;
    private int statusCode;
    private String message;
    private List<T> data;

    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private boolean last;

    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();

    public static <T> PagedApiResponse<T> of(Page<T> page, String message) {
        return PagedApiResponse.<T>builder()
                .success(true)
                .statusCode(200)
                .message(message)
                .data(page.getContent())
                .page(page.getNumber())
                .size(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }
}
