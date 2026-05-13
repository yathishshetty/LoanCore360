package com.loanAccountandDisbursement.client;

import com.loanAccountandDisbursement.config.FeignClientConfig;
import com.loanAccountandDisbursement.dto.EmiGenerationRequest;
import com.loanAccountandDisbursement.dto.ScheduleItem;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;

@FeignClient(
        name = "loan-servicing-service",
        configuration = FeignClientConfig.class
)
public interface LoanServicingClient {

    @PostMapping("/api/v1/schedules/generate")
    void generateSchedule(@RequestBody EmiGenerationRequest request);

    @GetMapping("/api/v1/schedules/internal/loan/{loanAccountId}")
    List<ScheduleItem> getSchedule(@PathVariable("loanAccountId") Long loanAccountId);
}