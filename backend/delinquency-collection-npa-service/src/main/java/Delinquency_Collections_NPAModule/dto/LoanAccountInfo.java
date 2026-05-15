package Delinquency_Collections_NPAModule.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

/**
 * Slim view of the LoanAccount response we get from
 * loan-account-and-disburse-service's internal endpoint. We only care about
 * the enriched customerName here; ignore unknown fields so the DTO doesn't
 * have to mirror the full entity shape.
 */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class LoanAccountInfo {
    private Long loanAccountId;
    private String customerName;
}
