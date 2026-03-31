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


        /**
         * Checks if any existing rule for this product overlaps with the proposed date range.
         * Used before adding or updating a rule to prevent conflicts.
         * excludeRuleId = null when adding new, = ruleId when updating existing
         */
        @Query("""
       SELECT COUNT(r) > 0 FROM InterestRule r
       WHERE r.loanProduct.productId = :productId
         AND (:excludeRuleId IS NULL OR r.ruleId <> :excludeRuleId)
         AND r.effectiveFrom <= :proposedTo
         AND (r.effectiveTo IS NULL OR r.effectiveTo >= :proposedFrom)
       """)
        boolean existsOverlappingRule(
                @Param("productId") Long productId,
                @Param("proposedFrom") LocalDate proposedFrom,
                @Param("proposedTo") LocalDate proposedTo,
                @Param("excludeRuleId") Long excludeRuleId);

    }
