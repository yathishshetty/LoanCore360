package com.loancore360.product_service.repository;

import com.loancore360.product_service.entity.LoanProduct;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LoanProductRepository extends JpaRepository<LoanProduct, Integer> {
}
