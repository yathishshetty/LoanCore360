package com.loancore360.product_service.controller;

import com.loancore360.product_service.dto.request.InterestRuleRequest;
import com.loancore360.product_service.dto.response.ApiResponse;
import com.loancore360.product_service.dto.response.InterestRuleResponse;
import com.loancore360.product_service.service.InterestRuleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/loan-products/{productId}/interest-rules")
@RequiredArgsConstructor
public class InterestRuleController {

    private final InterestRuleService interestRuleService;

    /** POST /api/v1/loan-products/{productId}/interest-rules */
    @PostMapping
    @PreAuthorize("hasRole('BANK_ADMIN')")
    // WHY: Only Bank Admin configures interest rates
    public ResponseEntity<ApiResponse<InterestRuleResponse>> addRule(
            @PathVariable Long productId,
            @Valid @RequestBody InterestRuleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Interest rule added", interestRuleService.addRule(productId, request)));
    }

    /** GET /api/v1/loan-products/{productId}/interest-rules — full history */
    @GetMapping
    @PreAuthorize("hasAnyRole('BANK_ADMIN', 'BRANCH_OFFICER', 'CREDIT_APPROVER')")
    // WHY: Rate history visible to all internal staff
    public ResponseEntity<ApiResponse<List<InterestRuleResponse>>> getRules(@PathVariable Long productId) {
        return ResponseEntity.ok(ApiResponse.success(interestRuleService.getRulesForProduct(productId)));
    }

    /**
     * GET /api/v1/loan-products/{productId}/interest-rules/current
     * Rate effective today — called by loan-account-service during origination.
     */
    @GetMapping("/current")
    @PreAuthorize("hasAnyRole('BANK_ADMIN', 'BRANCH_OFFICER', " +
            "'CREDIT_APPROVER', 'DISBURSEMENT_SERVICE')")
    // WHY: /current is the most called endpoint
    // Also called by Disbursement microservice using service account
    // DISBURSEMENT_SERVICE role used by that microservice's JWT
    public ResponseEntity<ApiResponse<InterestRuleResponse>> getCurrentRate(@PathVariable Long productId) {
        return interestRuleService.getCurrentEffectiveRate(productId)
                .map(r -> ResponseEntity.ok(ApiResponse.success(r)))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(ApiResponse.error("No active interest rule found for product " + productId)));
    }

    /** PUT /api/v1/loan-products/{productId}/interest-rules/{ruleId} */
    @PutMapping("/{ruleId}")
    @PreAuthorize("hasRole('BANK_ADMIN')")
    // WHY: Rate updates are Bank Admin only
    public ResponseEntity<ApiResponse<InterestRuleResponse>> updateRule(
            @PathVariable Long productId,
            @PathVariable Long ruleId,
            @Valid @RequestBody InterestRuleRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                "Interest rule updated", interestRuleService.updateRule(productId, ruleId, request)));
    }

    /** DELETE /api/v1/loan-products/{productId}/interest-rules/{ruleId} */
    @DeleteMapping("/{ruleId}")
    @PreAuthorize("hasRole('BANK_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteRule(
            @PathVariable Long productId,
            @PathVariable Long ruleId) {
        interestRuleService.deleteRule(productId, ruleId);
        return ResponseEntity.ok(ApiResponse.success("Interest rule deleted", null));
    }
}
