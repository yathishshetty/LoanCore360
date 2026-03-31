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

        InterestRule rule = InterestRule.builder()
                .loanProduct(product)
                .rate(request.getRate())
                .effectiveFrom(request.getEffectiveFrom())
                .effectiveTo(request.getEffectiveTo())
                .build();

        InterestRule saved = ruleRepository.save(rule);
        log.info("Added InterestRule [id={}] to product [id={}] rate={}%", saved.getRuleId(), productId, saved.getRate());
        return toResponse(saved);
    }

    @Override
    public List<InterestRuleResponse> getRulesForProduct(Long productId) {
        ensureProductExists(productId);
        return ruleRepository.findByLoanProduct_ProductIdOrderByEffectiveFromDesc(productId)
                .stream().map(this::toResponse).toList();
    }

    @Override
    public Optional<InterestRuleResponse> getCurrentEffectiveRate(Long productId) {
        ensureProductExists(productId);
        return ruleRepository.findCurrentEffectiveRate(productId).map(this::toResponse);
    }

    @Override
    @Transactional
    public InterestRuleResponse updateRule(Long productId, Long ruleId, InterestRuleRequest request) {
        InterestRule rule = fetchRuleOrThrow(productId, ruleId);
        validateDateRange(request);
        validateNoOverlap(productId, request, ruleId);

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
        ruleRepository.delete(rule);
        log.warn("Deleted InterestRule [id={}] from product [id={}]", ruleId, productId);
    }

    /* ---- helpers ---- */

    private LoanProduct fetchProductOrThrow(Long productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> ResourceNotFoundException.of("LoanProduct", productId));
    }

    private void ensureProductExists(Long productId) {
        if (!productRepository.existsById(productId))
            throw ResourceNotFoundException.of("LoanProduct", productId);
    }

    private InterestRule fetchRuleOrThrow(Long productId, Long ruleId) {
        InterestRule rule = ruleRepository.findById(ruleId)
                .orElseThrow(() -> ResourceNotFoundException.of("InterestRule", ruleId));
        if (!rule.getLoanProduct().getProductId().equals(productId))
            throw new BusinessValidationException(
                    "InterestRule " + ruleId + " does not belong to product " + productId);
        return rule;
    }

    private void validateDateRange(InterestRuleRequest req) {
        if (req.getEffectiveTo() != null && !req.getEffectiveTo().isAfter(req.getEffectiveFrom()))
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
                .build();
    }


    /**
     * Prevents overlapping date ranges for the same product.
     * excludeRuleId is null when adding, actual ruleId when updating (to exclude self from check).
     */
    private void validateNoOverlap(Long productId, InterestRuleRequest request, Long excludeRuleId) {

        // If effectiveTo is null (open-ended), use a far future date for overlap check
        LocalDate proposedTo = request.getEffectiveTo() != null
                ? request.getEffectiveTo()
                : LocalDate.of(9999, 12, 31);

        boolean overlaps = ruleRepository.existsOverlappingRule(
                productId,
                request.getEffectiveFrom(),
                proposedTo,
                excludeRuleId);

        if (overlaps) {
            throw new BusinessValidationException(
                    "An interest rule already exists for this product that overlaps with " +
                            request.getEffectiveFrom() + " to " +
                            (request.getEffectiveTo() != null ? request.getEffectiveTo() : "open-ended") +
                            ". Close the existing rule first before adding a new one.");
        }
    }
}
