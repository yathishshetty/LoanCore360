package com.loancore360.product_service.repository;

import com.loancore360.product_service.entity.InterestRule;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InterestRuleRepository     extends JpaRepository<InterestRule, Integer> {
}
