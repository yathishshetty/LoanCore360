package Delinquency_Collections_NPAModule.client;

import Delinquency_Collections_NPAModule.config.FeignClientConfig;
import Delinquency_Collections_NPAModule.dto.LoanAccountInfo;
import Delinquency_Collections_NPAModule.dto.LoanAccountStatusRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
        name = "loanaccountanddisbursement",
        configuration = FeignClientConfig.class
)
public interface LoanAccountClient {

    @PostMapping("/loanaccount/internal/{id}/status")
    void updateLoanStatus(@PathVariable Long id,
                          @RequestBody LoanAccountStatusRequest request);

    // Read-only lookup used to enrich delinquency responses with customerName.
    // Targets the existing /loanaccount/internal/{id} endpoint which is
    // authenticated() in loan-account-and-disburse-service's SecurityConfig -
    // no extra role grant needed.
    @GetMapping("/loanaccount/internal/{id}")
    LoanAccountInfo getLoanAccountInternal(@PathVariable Long id);
}