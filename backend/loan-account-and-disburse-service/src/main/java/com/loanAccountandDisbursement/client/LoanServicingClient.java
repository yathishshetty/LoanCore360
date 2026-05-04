package com.loanAccountandDisbursement.client;

import com.loanAccountandDisbursement.config.FeignClientConfig;
import com.loanAccountandDisbursement.dto.EmiGenerationRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
        name = "loan-servicing-service",
        configuration = FeignClientConfig.class
)
public interface LoanServicingClient {

    @PostMapping("/api/v1/schedules/generate")
    void generateSchedule(@RequestBody EmiGenerationRequest request);
}