package Delinquency_Collections_NPAModule.dto;

import Delinquency_Collections_NPAModule.enums.Status;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class DelinquencyResponseDTO {
    private Long loanId;
    private Integer dpd;
    private String currentBucket;
    private Status accountStatus;
    private String message; // Extra field not in Entity
}
