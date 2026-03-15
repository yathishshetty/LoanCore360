package com.loancore360.product_service.repository;

import com.loancore360.product_service.entity.LoanProduct;
import com.loancore360.product_service.enums.Category;
import com.loancore360.product_service.enums.ProductStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;


import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

public interface LoanProductRepository extends JpaRepository<LoanProduct, Long> {

     List<LoanProduct> findByStatus(ProductStatus status);

     List<LoanProduct> findByCategory(Category category);

     List<LoanProduct> findByCategoryAndStatus(Category category, String status);

     boolean existsByNameIgnoreCase(String name) ;

    /**
     * Find products that are active and whose amount/tenure range covers
     * the customer's request. Used by the loan origination service.
     */
    @Query("""
           SELECT p FROM LoanProduct p
           WHERE p.status = 'Active'
             AND p.minAmount <= :amount
             AND p.maxAmount >= :amount
             AND p.minTenure <= :tenureMonths
             AND p.maxTenure >= :tenureMonths
           """)

    List<LoanProduct> findEligibleProducts(@Param("amount") BigDecimal amount,
                                           @Param("tenureMonths") Integer tenureMonths);

    Page<LoanProduct> findAll(Pageable pageable);






}
