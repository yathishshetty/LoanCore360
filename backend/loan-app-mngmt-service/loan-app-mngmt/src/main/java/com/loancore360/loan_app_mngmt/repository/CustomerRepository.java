package com.loancore360.loan_app_mngmt.repository;

import com.loancore360.loan_app_mngmt.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    Optional<Customer> findByContactInfo(String contactInfo);

}