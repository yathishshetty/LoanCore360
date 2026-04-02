package com.loancore360.m22.service.impl;

import com.loancore360.m22.constant.*;
import com.loancore360.m22.dto.request.*;
import com.loancore360.m22.dto.response.*;
import com.loancore360.m22.entity.Customer;
import com.loancore360.m22.exception.BusinessException;
import com.loancore360.m22.exception.ResourceNotFoundException;
import com.loancore360.m22.repository.CustomerRepository;
import com.loancore360.m22.repository.LoanApplicationRepository;
import com.loancore360.m22.service.CustomerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CustomerServiceImpl implements CustomerService {

    private final CustomerRepository customerRepository;
    private final LoanApplicationRepository loanApplicationRepository;

    @Override
    @Transactional
    public CustomerResponse createCustomer(CustomerRequest request) {
        if (customerRepository.existsByContactInfo(request.contactInfo())) {
            throw new BusinessException("A customer with contact info '" + request.contactInfo() + "' already exists");
        }
        Customer customer = Customer.builder()
                .name(request.name())
                .dob(request.dob())
                .contactInfo(request.contactInfo())
                .kycStatus(request.kycStatus())
                .segment(request.segment())
                .customerStatus(CustomerStatus.ACTIVE)
                .build();
        Customer saved = customerRepository.save(customer);
        log.info("Created customer with ID {}", saved.getCustomerId());
        return toResponse(saved);
    }

    @Override
    public List<CustomerResponse> getAllCustomers() {
        return customerRepository.findAll().stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public CustomerResponse getCustomerById(Long id) {
        return toResponse(findById(id));
    }

    @Override
    public CustomerResponse getCustomerByContactInfo(String contactInfo) {
        return toResponse(customerRepository.findByContactInfo(contactInfo)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with contact: " + contactInfo)));
    }

    @Override
    public List<CustomerResponse> searchCustomersByName(String name) {
        return customerRepository.findByNameContainingIgnoreCase(name).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<CustomerResponse> getCustomersBySegment(CustomerSegment segment) {
        return customerRepository.findBySegment(segment).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<CustomerResponse> getCustomersByKYCStatus(KYCStatus kycStatus) {
        return customerRepository.findByKycStatus(kycStatus).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<CustomerResponse> getCustomersByStatus(CustomerStatus status) {
        return customerRepository.findByCustomerStatus(status).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public CustomerResponse updateCustomer(Long id, CustomerRequest request) {
        Customer customer = findById(id);
        if (!customer.getContactInfo().equals(request.contactInfo())
                && customerRepository.existsByContactInfo(request.contactInfo())) {
            throw new BusinessException("Contact info '" + request.contactInfo() + "' is already taken");
        }
        customer.setName(request.name());
        customer.setDob(request.dob());
        customer.setContactInfo(request.contactInfo());
        customer.setKycStatus(request.kycStatus());
        customer.setSegment(request.segment());
        return toResponse(customerRepository.save(customer));
    }

    @Override
    @Transactional
    public CustomerResponse updateKYCStatus(Long id, KYCUpdateRequest request) {
        Customer customer = findById(id);
        customer.setKycStatus(request.kycStatus());
        log.info("KYC status updated for customer {} to {}", id, request.kycStatus());
        return toResponse(customerRepository.save(customer));
    }

    @Override
    @Transactional
    public CustomerResponse updateCustomerStatus(Long id, CustomerStatus status) {
        Customer customer = findById(id);
        customer.setCustomerStatus(status);
        log.info("Customer {} status changed to {}", id, status);
        return toResponse(customerRepository.save(customer));
    }

    @Override
    @Transactional
    public void deleteCustomer(Long id) {
        Customer customer = findById(id);
        long appCount = loanApplicationRepository.countByCustomerId(id);
        if (appCount > 0) {
            throw new BusinessException("Cannot delete customer with " + appCount + " associated loan application(s)");
        }
        customerRepository.delete(customer);
        log.info("Deleted customer {}", id);
    }

    @Override
    public List<LoanApplicationResponse> getApplicationsByCustomer(Long customerId) {
        findById(customerId);
        return loanApplicationRepository.findByCustomerOrderByDateDesc(customerId).stream()
                .map(app -> new LoanApplicationResponse(
                        app.getApplicationId(),
                        app.getCustomer().getCustomerId(),
                        app.getCustomer().getName(),
                        app.getCustomer().getContactInfo(),
                        app.getProductId(),
                        app.getRequestedAmount(),
                        app.getTenureMonths(),
                        app.getApplicationDate(),
                        app.getStatus().name(),
                        app.getRemarks(),
                        app.getDocuments().size()
                ))
                .collect(Collectors.toList());
    }

    @Override
    public EligibilityResponse checkCustomerEligibility(Long customerId) {
        Customer customer = findById(customerId);
        List<String> failures = new ArrayList<>();

        if (customer.getCustomerStatus() == CustomerStatus.BLACKLISTED) {
            failures.add("Customer is blacklisted");
        }
        if (customer.getCustomerStatus() == CustomerStatus.CLOSED) {
            failures.add("Customer account is closed");
        }
        if (customer.getKycStatus() != KYCStatus.VERIFIED) {
            failures.add("KYC is not verified (current status: " + customer.getKycStatus() + ")");
        }
        int age = Period.between(customer.getDob(), LocalDate.now()).getYears();
        if (age < 18) {
            failures.add("Customer must be at least 18 years old (current age: " + age + ")");
        }
        if (age > 70) {
            failures.add("Customer exceeds maximum eligible age of 70 (current age: " + age + ")");
        }

        boolean eligible = failures.isEmpty();
        return new EligibilityResponse(eligible, failures,
                eligible ? "Customer is eligible to apply for a loan" : "Customer is not eligible: " + String.join("; ", failures));
    }

    @Override
    public long countCustomers() {
        return customerRepository.count();
    }

    @Override
    public Map<String, Object> getCustomerStatistics() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalCustomers", customerRepository.count());
        stats.put("byStatus", Map.of(
                "ACTIVE", customerRepository.countByCustomerStatus(CustomerStatus.ACTIVE),
                "BLACKLISTED", customerRepository.countByCustomerStatus(CustomerStatus.BLACKLISTED),
                "CLOSED", customerRepository.countByCustomerStatus(CustomerStatus.CLOSED)
        ));
        stats.put("bySegment", Map.of(
                "RETAIL", customerRepository.countBySegment(CustomerSegment.RETAIL),
                "CORPORATE", customerRepository.countBySegment(CustomerSegment.CORPORATE)
        ));
        return stats;
    }

    private Customer findById(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + id));
    }

    private CustomerResponse toResponse(Customer c) {
        long appCount = loanApplicationRepository.countByCustomerId(c.getCustomerId());
        return new CustomerResponse(
                c.getCustomerId(),
                c.getName(),
                c.getDob(),
                c.getContactInfo(),
                c.getKycStatus().name(),
                c.getSegment().name(),
                c.getCustomerStatus().name(),
                appCount
        );
    }
}
