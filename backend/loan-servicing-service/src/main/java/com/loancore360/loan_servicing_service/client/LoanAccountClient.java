package com.loancore360.loan_servicing_service.client;

import com.loancore360.loan_servicing_service.config.FeignClientConfig;
import com.loancore360.loan_servicing_service.dto.LoanAccountResponse;
import com.loancore360.loan_servicing_service.dto.LoanStatusUpdateRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
        name = "loanaccountanddisbursement",
        configuration = FeignClientConfig.class
)
public interface LoanAccountClient {

    @GetMapping("/loanaccount/{id}")
    LoanAccountResponse getLoanAccount(@PathVariable Long id);

    @PostMapping("/loanaccount/{id}/status")
    LoanAccountResponse updateLoanStatus(@PathVariable Long id,
                                         @RequestBody LoanStatusUpdateRequest request);
    @PostMapping("/disbursement/internal/{loanAccountId}/close")
    void closeDisbursement(@PathVariable Long loanAccountId);

}