package Delinquency_Collections_NPAModule.client;

import Delinquency_Collections_NPAModule.config.FeignClientConfig;
import Delinquency_Collections_NPAModule.dto.LoanAccountStatusRequest;
import org.springframework.cloud.openfeign.FeignClient;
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
}