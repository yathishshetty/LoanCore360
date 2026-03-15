package com.loancore360.product_service.service.impl;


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
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;

import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;


@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class LoanProductServiceImpl implements LoanProductService  {

    private final LoanProductRepository productRepository;

    @Override
    @Transactional
    public LoanProductResponse createProduct(LoanProductRequest request){
        validateAmountAndTenure(request);
        ensureNameUnique(request.getName().trim(),null);

        LoanProduct product=LoanProduct.builder()
                .name(request.getName().trim())
                .category(request.getProductCategory())
                .minAmount(request.getMinAmount())
                .maxAmount(request.getMaxAmount())
                .minTenure(request.getMinTenure())
                .interestMethod(request.getInterestMethod())
                .status(ProductStatus.ACTIVE)
                .build();

        LoanProduct saved= productRepository.save(product);
        log.info("Created LoanProduct [id={}] name{}", saved.getProductID(),saved.getName() );
        return toResponse(saved, false);
    }

    @Override
    public LoanProductResponse getProductById(Long productId){
        return toResponse(fetchOrThrow(productId),false);
    }

    @Override
    public LoanProductResponse getFullDetails(Long productId) {
        return toResponse(fetchOrThrow(productId), true);
    }

    @Override
    public Page<LoanProductResponse> getAll(Pageable pageable) {
        return productRepository.findAll(pageable).map(p -> toResponse(p, false));
    }

    @Override
    public List<LoanProductResponse> getByCategory(Category category) {
        return productRepository.findByCategory(category).stream()
                .map(p -> toResponse(p, false)).toList();
    }


    @Override
    public List<LoanProductResponse> getByStatus(ProductStatus status) {
        return productRepository.findByStatus(status).stream()
                .map(p -> toResponse(p, false)).toList();
    }

    @Override
    public List<LoanProductResponse> findEligibleProducts(BigDecimal amount, Integer tenureMonths) {
        return productRepository.findEligibleProducts(amount,tenureMonths).stream()
                .map(p-> toResponse(p,false)).toList();
    }


    //-------------------------------------------------UPDATE
    @Override
    @Transactional
    public LoanProductResponse update(Long productId, LoanProductRequest request) {
        LoanProduct product = fetchOrThrow(productId);
        validateAmountAndTenure(request);
        ensureNameUnique(request.getName().trim(), productId);

        product.setName(request.getName().trim());
        product.setCategory(request.getProductCategory());
        product.setMinAmount(request.getMinAmount());
        product.setMaxAmount(request.getMaxAmount());
        product.setMinTenure(request.getMinTenure());
        product.setMaxTenure(request.getMaxTenure());
        product.setInterestMethod(request.getInterestMethod());

        log.info("Updated LoanProduct [id={}]", productId);
        return toResponse(productRepository.save(product), false);
    }


    @Override
    @Transactional
    public LoanProductResponse changeStatus(Long productId, ProductStatus newStatus) {
        LoanProduct product = fetchOrThrow(productId);
        product.setStatus(newStatus);
        log.info("Changed LoanProduct [id={}] status → {}", productId, newStatus);
        return toResponse(productRepository.save(product), false);
    }

    // ------------------------------------------------------------------ DELETE
    @Override
    @Transactional
    public void delete(Long productId) {
        LoanProduct product = fetchOrThrow(productId);
        if (ProductStatus.ACTIVE==product.getStatus()) {
            throw new BusinessValidationException(
                    "Cannot delete an Active product. Change its status to Inactive or Discontinued first.");
        }
        productRepository.delete(product);
        log.warn("Deleted LoanProduct [id={}]", productId);
    }

    // ------------------------------------------------------------------ HELPERS


    private LoanProduct fetchOrThrow(Long productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> ResourceNotFoundException.of("LoanProduct", productId));
    }

    private void validateAmountAndTenure(LoanProductRequest request) throws BusinessValidationException {
        if(request.getMaxAmount().compareTo(request.getMinAmount())<0){
            throw new BusinessValidationException("maxAmount must be >= minAmount");
        }
        if(request.getMaxTenure().compareTo(request.getMinTenure())<0){
            throw new BusinessValidationException("maxTenure must be >= minTenure");
        }
    }

    private void ensureNameUnique(String name,  Long excludeId) {
        if(!productRepository.existsByNameIgnoreCase(name)) return;

        if(excludeId !=null){
            productRepository.findById(excludeId).ifPresent(existing -> {
                if(!existing.getName().equalsIgnoreCase(name)) {
                    throw new BusinessValidationException(
                            "A loan product named '" + name + "' already exists.");
                }
            });
        }else {
            throw  new BusinessValidationException("A loan product named '" + name + "' already exists.");
        }
    }


    LoanProductResponse toResponse(LoanProduct p, boolean includeRules) {
        LoanProductResponse.LoanProductResponseBuilder b=LoanProductResponse.builder()
                 .productId(p.getProductID())
                 .name(p.getName())
                 .category(p.getCategory())
                 .minAmount(p.getMinAmount())
                 .maxAmount(p.getMaxAmount())
                 .minTenure(p.getMinTenure())
                 .maxTenure(p.getMaxTenure())
                 .interestMethod(p.getInterestMethod())
                 .status(p.getStatus());

        if(includeRules){
            b.interestRules(p.getInterestRules().stream().map(r->
                            InterestRuleResponse.builder()
                                    .ruleId(r.getRuleId())
                                    .productId(p.getProductID())
                                    .rate(r.getRate())
                                    .effectiveFrom(r.getEffectiveFrom())
                                    .effectiveTo(r.getEffectiveTo())
                                    .currentlyActive(r.getEffectiveTo()==null
                                                || !r.getEffectiveTo().isBefore((LocalDate.now())))
                                    .build()).toList());
            b.chargeRules(p.getChargeRules().stream().map(c->
                    ChargeRuleResponse.builder()
                            .chargeId(c.getChargeId())
                            .productId(p.getProductID())
                            .chargeType(c.getChargeType())
                            .amount(c.getAmount())
                            .mode(c.getMode())
                            .modeLabel(c.getMode()!=null ? c.getMode().getDbValue() : null)
                            .build()).toList());

        }
        return b.build();

    }



}
