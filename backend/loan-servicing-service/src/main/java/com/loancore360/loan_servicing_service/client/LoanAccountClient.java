package com.loancore360.loan_servicing_service.client;

import com.loancore360.loan_servicing_service.config.FeignClientConfig;
import com.loancore360.loan_servicing_service.dto.LoanAccountResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(
        name = "loanaccountanddisbursement",
        configuration = FeignClientConfig.class
)
public interface LoanAccountClient {

    @GetMapping("/loanaccount/{id}")
    LoanAccountResponse getLoanAccount(@PathVariable Long id);
}