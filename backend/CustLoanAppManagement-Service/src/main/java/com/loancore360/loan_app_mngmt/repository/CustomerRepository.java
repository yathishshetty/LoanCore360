package com.loancore360.loan_app_mngmt.repository;

import com.loancore360.loan_app_mngmt.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long> {
    // Modern way to check if a customer already exists by email/contactInfo
    Optional<Customer> findByContactInfo(String contactInfo);
}