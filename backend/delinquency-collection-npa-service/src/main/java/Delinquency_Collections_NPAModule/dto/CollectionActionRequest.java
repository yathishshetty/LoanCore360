package Delinquency_Collections_NPAModule.dto;

import lombok.Data;

@Data
public class CollectionActionRequest {
    private Long loanAccountId;
    private String actionType;
    private String notes;
}
