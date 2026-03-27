package com.loancore360.product_service.repository;

import com.loancore360.product_service.entity.InterestRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;


public interface InterestRuleRepository     extends JpaRepository<InterestRule, Long> {
    List<InterestRule> findByLoanProduct_ProductIdOrderByEffectiveFromDesc(Long productId);

    /**
     * Returns the interest rule(s) effective on a specific date.
     * The DB has UNIQUE(ProductID, EffectiveFrom) so there is at most one
     * rule per start date; multiple rules can be active on the same date
     * if a product has overlapping windows (which business rules should prevent).
     */
    @Query("""
           SELECT r FROM InterestRule r
           WHERE r.loanProduct.productId = :productId
             AND r.effectiveFrom <= :onDate
             AND (r.effectiveTo IS NULL OR r.effectiveTo >= :onDate)
           ORDER BY r.effectiveFrom DESC
           """)
    List<InterestRule> findEffectiveRulesOnDate(@Param("productId") Long productId,
                                                @Param("onDate") LocalDate onDate);

    default Optional<InterestRule> findCurrentEffectiveRate(Long productId) {
        List<InterestRule> results = findEffectiveRulesOnDate(productId, LocalDate.now());
        return results.isEmpty() ? Optional.empty() : Optional.of(results.get(0));
    }

    boolean existsByLoanProduct_ProductId(Long productId);
}
