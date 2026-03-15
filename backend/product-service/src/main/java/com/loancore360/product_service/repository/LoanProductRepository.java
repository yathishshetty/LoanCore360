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
import java.util.List;

public interface LoanProductRepository extends JpaRepository<LoanProduct, Long> {

    List<LoanProduct> findByStatus(ProductStatus status);

    List<LoanProduct> findByCategory(Category category);


    List<LoanProduct> findByCategoryAndStatus(Category category, ProductStatus status);

    boolean existsByNameIgnoreCase(String name);


    @Query("""
           SELECT p FROM LoanProduct p
           WHERE p.status = com.loancore360.product_service.enums.ProductStatus.ACTIVE
             AND p.minAmount <= :amount
             AND p.maxAmount >= :amount
             AND p.minTenure <= :tenureMonths
             AND p.maxTenure >= :tenureMonths
           """)
    List<LoanProduct> findEligibleProducts(@Param("amount") BigDecimal amount,
                                           @Param("tenureMonths") Integer tenureMonths);

    Page<LoanProduct> findAll(Pageable pageable);
}
