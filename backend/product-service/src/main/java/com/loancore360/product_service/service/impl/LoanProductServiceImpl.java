package com.loancore360.product_service.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.loancore360.product_service.audit.AuditContext;
import com.loancore360.product_service.audit.AuditService;
import com.loancore360.product_service.dto.request.LoanProductRequest;
import com.loancore360.product_service.dto.response.ChargeRuleResponse;
import com.loancore360.product_service.dto.response.InterestRuleResponse;
import com.loancore360.product_service.dto.response.LoanProductResponse;
import com.loancore360.product_service.entity.LoanProduct;
import com.loancore360.product_service.enums.*;
import com.loancore360.product_service.exception.BusinessValidationException;
import com.loancore360.product_service.exception.ResourceNotFoundException;
import com.loancore360.product_service.repository.LoanProductRepository;
import com.loancore360.product_service.service.LoanProductService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class LoanProductServiceImpl implements LoanProductService {

    private final LoanProductRepository productRepository;
    private final AuditService auditService;
    // ADDED: injected via @RequiredArgsConstructor

    private final ObjectMapper objectMapper =
            new ObjectMapper().registerModule(new JavaTimeModule());
    // For capturing old snapshots before update

    @Override
    @Transactional
    public LoanProductResponse createProduct(LoanProductRequest request) {
        validateAmountAndTenure(request);
        ensureNameUnique(request.getName().trim(), null);

        LoanProduct product = LoanProduct.builder()
                .name(request.getName().trim())
                .category(request.getProductCategory())
                .minAmount(request.getMinAmount())
                .maxAmount(request.getMaxAmount())
                .minTenure(request.getMinTenure())
                .maxTenure(request.getMaxTenure())
                .interestMethod(request.getInterestMethod())
                .status(ProductStatus.ACTIVE)
                .createdBy(AuditContext.getCurrentUser())
                // ADDED: "DUMMY_ADMIN" now, JWT user later
                .createdAt(LocalDateTime.now())
                // ADDED: exact creation timestamp
                .build();

        LoanProduct saved = productRepository.save(product);

        auditService.logCreate("LoanProduct", saved.getProductId(), saved);
        // ADDED: write CREATE entry to AuditLog table
        // Action=CREATE, OldValue=null, NewValue={full product JSON}

        log.info("Created LoanProduct [id={}] name={} by {}",
                saved.getProductId(), saved.getName(), saved.getCreatedBy());
        return toResponse(saved, false);
    }

    @Override
    public LoanProductResponse getProductById(Long productId) {
        return toResponse(fetchOrThrow(productId), false);
    }

    @Override
    public LoanProductResponse getFullDetails(Long productId) {
        return toResponse(fetchOrThrow(productId), true);
    }

    @Override
    public Page<LoanProductResponse> getAll(Pageable pageable) {
        return productRepository.findByIsDeletedFalse(pageable)
                .map(p -> toResponse(p, false));
    }

    @Override
    public List<LoanProductResponse> getByCategory(Category category) {
        return productRepository.findByCategoryAndIsDeletedFalse(category)
                .stream().map(p -> toResponse(p, false)).toList();
    }

    @Override
    public List<LoanProductResponse> getByStatus(ProductStatus status) {
        return productRepository.findByStatusAndIsDeletedFalse(status)
                .stream().map(p -> toResponse(p, false)).toList();
    }

    @Override
    public List<LoanProductResponse> findEligibleProducts(
            BigDecimal amount, Integer tenureMonths) {
        return productRepository.findEligibleProducts(amount, tenureMonths)
                .stream().map(p -> toResponse(p, false)).toList();
    }

    @Override
    @Transactional
    public LoanProductResponse update(Long productId, LoanProductRequest request) {
        LoanProduct product = fetchOrThrow(productId);
        validateAmountAndTenure(request);
        ensureNameUnique(request.getName().trim(), productId);

        String oldSnapshot = toJsonSnapshot(product);
        // ADDED: capture BEFORE making any changes
        // Once setters are called, old values are gone
        // Must snapshot NOW while values are still original

        product.setName(request.getName().trim());
        product.setCategory(request.getProductCategory());
        product.setMinAmount(request.getMinAmount());
        product.setMaxAmount(request.getMaxAmount());
        product.setMinTenure(request.getMinTenure());
        product.setMaxTenure(request.getMaxTenure());
        product.setInterestMethod(request.getInterestMethod());
        product.setUpdatedBy(AuditContext.getCurrentUser());
        // ADDED: WHO made this update
        product.setUpdatedAt(LocalDateTime.now());
        // ADDED: WHEN this update happened

        LoanProduct saved = productRepository.save(product);

        auditService.logUpdate("LoanProduct", productId, oldSnapshot, saved);
        // ADDED: write UPDATE entry — old snapshot vs new saved state

        log.info("Updated LoanProduct [id={}] by {}", productId,
                AuditContext.getCurrentUser());
        return toResponse(saved, false);
    }

    @Override
    @Transactional
    public LoanProductResponse changeStatus(Long productId, ProductStatus newStatus) {
        LoanProduct product = fetchOrThrow(productId);

        String oldSnapshot = toJsonSnapshot(product);
        // ADDED: capture old status before changing

        product.setStatus(newStatus);
        product.setUpdatedBy(AuditContext.getCurrentUser());
        // ADDED
        product.setUpdatedAt(LocalDateTime.now());
        // ADDED

        LoanProduct saved = productRepository.save(product);

        auditService.logUpdate("LoanProduct", productId, oldSnapshot, saved);
        // ADDED: audit records old status and new status

        log.info("Changed LoanProduct [id={}] status → {} by {}",
                productId, newStatus, AuditContext.getCurrentUser());
        return toResponse(saved, false);
    }

    @Override
    @Transactional
    public void delete(Long productId) {
        LoanProduct product = fetchOrThrow(productId);

        if (ProductStatus.ACTIVE == product.getStatus()) {
            throw new BusinessValidationException(
                    "Cannot delete an ACTIVE product. " +
                            "Change its status to INACTIVE or RETIRED first.");
        }

        String oldSnapshot = toJsonSnapshot(product);
        // ADDED: capture full state before soft deletion

        product.setIsDeleted(true);
        product.setDeletedAt(LocalDateTime.now());
        product.setUpdatedBy(AuditContext.getCurrentUser());
        // ADDED: who triggered the deletion
        product.setUpdatedAt(LocalDateTime.now());
        // ADDED: when deletion happened

        productRepository.save(product);

        auditService.logDelete("LoanProduct", productId, oldSnapshot,
                "Soft deleted — status was " + product.getStatus());
        // ADDED: audit DELETE entry with full snapshot of what was deleted
        // Remarks capture context — what status was the product in when deleted

        log.warn("Soft deleted LoanProduct [id={}] by {} at {}",
                productId, AuditContext.getCurrentUser(), product.getDeletedAt());
    }

    // ------------------------------------------------------------------ HELPERS

    private LoanProduct fetchOrThrow(Long productId) {
        return productRepository.findByProductIdAndIsDeletedFalse(productId)
                .orElseThrow(() -> ResourceNotFoundException.of("LoanProduct", productId));
    }

    private void validateAmountAndTenure(LoanProductRequest request) {
        if (request.getMaxAmount().compareTo(request.getMinAmount()) < 0)
            throw new BusinessValidationException("maxAmount must be >= minAmount");
        if (request.getMaxTenure().compareTo(request.getMinTenure()) < 0)
            throw new BusinessValidationException("maxTenure must be >= minTenure");
    }

    private void ensureNameUnique(String name, Long excludeId) {
        if (!productRepository.existsByNameIgnoreCaseAndIsDeletedFalse(name)) return;
        if (excludeId != null) {
            productRepository.findByProductIdAndIsDeletedFalse(excludeId)
                    .ifPresent(existing -> {
                        if (!existing.getName().equalsIgnoreCase(name))
                            throw new BusinessValidationException(
                                    "A loan product named '" + name + "' already exists.");
                    });
        } else {
            throw new BusinessValidationException(
                    "A loan product named '" + name + "' already exists.");
        }
    }

    private String toJsonSnapshot(Object obj) {
        // ADDED: helper to capture old state before update/delete
        // Returns JSON string of the object's current state
        // Must be called BEFORE any setters are called
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (JsonProcessingException e) {
            log.error("Failed to snapshot object for audit: {}", e.getMessage());
            return "{\"error\":\"snapshot failed\"}";
            // Fallback — audit snapshot failure must never break main operation
        }
    }

    LoanProductResponse toResponse(LoanProduct p, boolean includeRules) {
        LoanProductResponse.LoanProductResponseBuilder b = LoanProductResponse.builder()
                .productId(p.getProductId())
                .name(p.getName())
                .category(p.getCategory())
                .minAmount(p.getMinAmount())
                .maxAmount(p.getMaxAmount())
                .minTenure(p.getMinTenure())
                .maxTenure(p.getMaxTenure())
                .interestMethod(p.getInterestMethod())
                .status(p.getStatus())
                .deletedAt(p.getDeletedAt())
                .createdBy(p.getCreatedBy())
                // ADDED in response
                .createdAt(p.getCreatedAt())
                // ADDED in response
                .updatedBy(p.getUpdatedBy())
                // ADDED in response — null if never updated
                .updatedAt(p.getUpdatedAt());
        // ADDED in response — null if never updated

        if (includeRules) {
            b.interestRules(p.getInterestRules().stream().map(r ->
                    InterestRuleResponse.builder()
                            .ruleId(r.getRuleId())
                            .productId(p.getProductId())
                            .rate(r.getRate())
                            .effectiveFrom(r.getEffectiveFrom())
                            .effectiveTo(r.getEffectiveTo())
                            .currentlyActive(r.getEffectiveTo() == null
                                    || !r.getEffectiveTo().isBefore(LocalDate.now()))
                            .build()).toList());

            b.chargeRules(p.getChargeRules().stream().map(c ->
                    ChargeRuleResponse.builder()
                            .chargeId(c.getChargeId())
                            .productId(p.getProductId())
                            .chargeType(c.getChargeType())
                            .amount(c.getAmount())
                            .mode(c.getMode())
                            .modeLabel(c.getMode() != null ? c.getMode().name() : null)
                            .build()).toList());
        }
        return b.build();
    }
}