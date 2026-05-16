package Delinquency_Collections_NPAModule.client;

import Delinquency_Collections_NPAModule.config.FeignClientConfig;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign client to loan-app-mngmt-service (Eureka id: loancore360-m22).
 *
 * Used by:
 *   - notifyCustomer: loanAccountId → applicationId (via LoanAccountClient)
 *     → customerUserId (this client) → notification-service.
 *   - cross-loan NPA propagation: applicationId → customerId (this client)
 *     so we can fetch all other loans for that customer.
 *
 * Both endpoints are internal, authenticated() only - no role gating - and
 * the inbound JWT is forwarded by FeignClientConfig so the caller's identity
 * propagates through.
 */
@FeignClient(
        name = "loancore360-m22",
        configuration = FeignClientConfig.class
)
public interface LoanApplicationClient {

    @GetMapping("/api/v1/applications/internal/{id}/customer-user-id")
    ResponseEntity<Long> getCustomerUserId(@PathVariable("id") Long applicationId);

    @GetMapping("/api/v1/applications/internal/{id}/customer-id")
    ResponseEntity<Long> getCustomerId(@PathVariable("id") Long applicationId);
}
