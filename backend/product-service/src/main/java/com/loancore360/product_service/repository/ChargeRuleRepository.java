package com.loancore360.product_service.repository;


import com.loancore360.product_service.entity.ChargeRule;
import com.loancore360.product_service.enums.ChargeType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChargeRuleRepository extends JpaRepository<ChargeRule, Long> {

    List<ChargeRule> findByLoanProduct_ProductId(Long productId);

    Optional<ChargeRule> findByLoanProduct_ProductIdAndChargeType(Long productId, ChargeType chargeType);

    boolean existsByLoanProduct_ProductIdAndChargeType(Long productId, ChargeType chargeType);
}
