package com.loancore360.product_service.service.impl;

import com.loancore360.product_service.dto.request.InterestRuleRequest;
import com.loancore360.product_service.dto.response.InterestRuleResponse;
import com.loancore360.product_service.entity.InterestRule;
import com.loancore360.product_service.entity.LoanProduct;
import com.loancore360.product_service.exception.BusinessValidationException;
import com.loancore360.product_service.exception.ResourceNotFoundException;
import com.loancore360.product_service.repository.InterestRuleRepository;
import com.loancore360.product_service.repository.LoanProductRepository;
import com.loancore360.product_service.service.InterestRuleService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class InterestRuleServiceImpl implements InterestRuleService {

    private final InterestRuleRepository ruleRepository;
    private final LoanProductRepository productRepository;

    @Override
    @Transactional
    public InterestRuleResponse addRule(Long productId, InterestRuleRequest request) {
        LoanProduct product = fetchProductOrThrow(productId);
        validateDateRange(request);
        validateNoOverlap(productId, request, null);
        // validateNoOverlap uses existsOverlappingRule
        // which now filters isDeleted = false
        // so soft-deleted rules don't block new rule creation

        InterestRule rule = InterestRule.builder()
                .loanProduct(product)
                .rate(request.getRate())
                .effectiveFrom(request.getEffectiveFrom())
                .effectiveTo(request.getEffectiveTo())
                // isDeleted defaults to false via @Builder.Default
                .build();

        InterestRule saved = ruleRepository.save(rule);
        log.info("Added InterestRule [id={}] to product [id={}] rate={}%",
                saved.getRuleId(), productId, saved.getRate());
        return toResponse(saved);
    }

    @Override
    public List<InterestRuleResponse> getRulesForProduct(Long productId) {
        ensureProductExists(productId);
        return ruleRepository
                .findByLoanProduct_ProductIdAndIsDeletedFalseOrderByEffectiveFromDesc(productId)
                .stream().map(this::toResponse).toList();
        // CHANGED: uses updated method — soft-deleted rules hidden
    }

    @Override
    public Optional<InterestRuleResponse> getCurrentEffectiveRate(Long productId) {
        ensureProductExists(productId);
        return ruleRepository.findCurrentEffectiveRate(productId).map(this::toResponse);
        // No change — findCurrentEffectiveRate calls findEffectiveRulesOnDate
        // which already filters isDeleted = false
    }

    @Override
    @Transactional
    public InterestRuleResponse updateRule(Long productId, Long ruleId,
                                           InterestRuleRequest request) {
        InterestRule rule = fetchRuleOrThrow(productId, ruleId);
        // fetchRuleOrThrow returns 404 for soft-deleted rules
        // Cannot update a soft-deleted rule

        validateDateRange(request);
        validateNoOverlap(productId, request, ruleId);
        // validateNoOverlap excludes self (ruleId) from overlap check
        // and also ignores soft-deleted rules

        rule.setRate(request.getRate());
        rule.setEffectiveFrom(request.getEffectiveFrom());
        rule.setEffectiveTo(request.getEffectiveTo());

        log.info("Updated InterestRule [id={}] on product [id={}]", ruleId, productId);
        return toResponse(ruleRepository.save(rule));
    }

    @Override
    @Transactional
    public void deleteRule(Long productId, Long ruleId) {
        InterestRule rule = fetchRuleOrThrow(productId, ruleId);
        // Handles: not found → 404
        // Handles: already soft-deleted → 404
        // Handles: wrong product → 422

        // SOFT DELETE
        rule.setIsDeleted(true);
        rule.setDeletedAt(LocalDateTime.now());

        ruleRepository.save(rule);
        // UPDATE InterestRule SET IsDeleted=true, DeletedAt=? WHERE RuleID=?
        // Row preserved — rate history never physically removed

        log.warn("Soft deleted InterestRule [id={}] from product [id={}] at {}",
                ruleId, productId, rule.getDeletedAt());
    }

    // ------------------------------------------------------------------ HELPERS

    private LoanProduct fetchProductOrThrow(Long productId) {
        return productRepository.findByProductIdAndIsDeletedFalse(productId)
                .orElseThrow(() -> ResourceNotFoundException.of("LoanProduct", productId));
        // CHANGED: uses soft-delete-aware method
        // Cannot add rules to a soft-deleted product
    }

    private void ensureProductExists(Long productId) {
        productRepository.findByProductIdAndIsDeletedFalse(productId)
                .orElseThrow(() -> ResourceNotFoundException.of("LoanProduct", productId));
        // CHANGED: checks only non-deleted products
        // Soft-deleted product → 404 → cannot query rules of deleted product
    }

    private InterestRule fetchRuleOrThrow(Long productId, Long ruleId) {
        InterestRule rule = ruleRepository.findByRuleIdAndIsDeletedFalse(ruleId)
                .orElseThrow(() -> ResourceNotFoundException.of("InterestRule", ruleId));
        // CHANGED: findByRuleIdAndIsDeletedFalse
        // Soft-deleted rule → Optional.empty() → 404
        // Cannot update or delete an already soft-deleted rule

        if (!rule.getLoanProduct().getProductId().equals(productId))
            throw new BusinessValidationException(
                    "InterestRule " + ruleId + " does not belong to product " + productId);
        return rule;
    }

    private void validateDateRange(InterestRuleRequest req) {
        if (req.getEffectiveTo() != null
                && !req.getEffectiveTo().isAfter(req.getEffectiveFrom()))
            throw new BusinessValidationException("effectiveTo must be after effectiveFrom");
    }

    private InterestRuleResponse toResponse(InterestRule r) {
        return InterestRuleResponse.builder()
                .ruleId(r.getRuleId())
                .productId(r.getLoanProduct().getProductId())
                .rate(r.getRate())
                .effectiveFrom(r.getEffectiveFrom())
                .effectiveTo(r.getEffectiveTo())
                .currentlyActive(r.getEffectiveTo() == null
                        || !r.getEffectiveTo().isBefore(LocalDate.now()))
                .deletedAt(r.getDeletedAt())
                // ADDED: expose deletedAt in response
                // null for normal rules, populated for soft-deleted ones
                .build();
    }

    private void validateNoOverlap(Long productId, InterestRuleRequest request,
                                   Long excludeRuleId) {
        LocalDate proposedTo = request.getEffectiveTo() != null
                ? request.getEffectiveTo()
                : LocalDate.of(9999, 12, 31);

        boolean overlaps = ruleRepository.existsOverlappingRule(
                productId,
                request.getEffectiveFrom(),
                proposedTo,
                excludeRuleId);
        // existsOverlappingRule now filters isDeleted = false
        // So soft-deleted rules are completely ignored in overlap check
        // Previously deleted date ranges are now freely reusable

        if (overlaps) {
            throw new BusinessValidationException(
                    "An interest rule already exists for this product that overlaps with "
                            + request.getEffectiveFrom() + " to "
                            + (request.getEffectiveTo() != null
                            ? request.getEffectiveTo() : "open-ended")
                            + ". Close the existing rule first before adding a new one.");
        }
    }
}