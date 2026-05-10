package com.loanAccountandDisbursement.client;

import com.loanAccountandDisbursement.config.FeignClientConfig;
import com.loanAccountandDisbursement.dto.LoanAppApiResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(
        name = "loancore360-m22",
        configuration = FeignClientConfig.class
)
public interface LoanApplicationClient {

    @GetMapping("/api/v1/applications/internal/{id}")
    LoanAppApiResponse getApplication(@PathVariable Long id);

    @GetMapping("/api/v1/applications/internal/{id}/customer-user-id")
    ResponseEntity<Long> getCustomerUserId(@PathVariable("id") Long applicationId);

}
