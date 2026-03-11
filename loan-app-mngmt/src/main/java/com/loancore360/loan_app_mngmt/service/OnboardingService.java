package com.loancore360.loan_app_mngmt.service;

import com.loancore360.loan_app_mngmt.constant.ApplicationStatus;
import com.loancore360.loan_app_mngmt.constant.CustomerSegment;
import com.loancore360.loan_app_mngmt.constant.KYCStatus;
import com.loancore360.loan_app_mngmt.dto.LoanApplicationRequest;
import com.loancore360.loan_app_mngmt.dto.OnboardingResponse;
import com.loancore360.loan_app_mngmt.entity.Customer;
import com.loancore360.loan_app_mngmt.entity.LoanApplication;
import com.loancore360.loan_app_mngmt.repository.CustomerRepository;
import com.loancore360.loan_app_mngmt.repository.LoanApplicationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.Period;
import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class OnboardingService {

    private final CustomerRepository customerRepository;
    private final LoanApplicationRepository loanApplicationRepository;

    @Transactional
    public OnboardingResponse processOnboarding(LoanApplicationRequest request) {
        // 1. Capture/Find Customer
        Customer customer = customerRepository.findByContactInfo(request.contactInfo())
                .orElseGet(() -> {
                    Customer newCustomer = new Customer();
                    newCustomer.setName(request.name());
                    newCustomer.setContactInfo(request.contactInfo());
                    newCustomer.setDob(request.dob());

                    // FIX: Ensure you are passing the Enum if the Entity expects it,
                    // or request.segment() directly if types match.
                    newCustomer.setSegment(request.segment());
                    newCustomer.setKycStatus(KYCStatus.PENDING);
                    return customerRepository.save(newCustomer);
                });

        // 2. Eligibility Check
        ApplicationStatus initialStatus = ApplicationStatus.SUBMITTED;
        String message = "Loan application submitted successfully!";

        int age = Period.between(customer.getDob(), LocalDate.now()).getYears();
        if (age < 18) {
            initialStatus = ApplicationStatus.REJECTED;
            message = "Loan Rejected: Applicant must be at least 18 years old.";
        }

        // 3. Create Loan Application
        LoanApplication application = new LoanApplication();
        application.setCustomer(customer);

        // FIX: Converting between Integer/Long and BigDecimal/Double
        application.setProductId(request.productId());
        application.setRequestedAmount(request.requestedAmount());

        application.setTenureMonths(request.tenureMonths());
        application.setApplicationDate(LocalDateTime.now());
        application.setStatus(initialStatus);

        LoanApplication savedApp = loanApplicationRepository.save(application);

        // 4. Return Response
        return new OnboardingResponse(
                customer.getCustomerId(),
                savedApp.getApplicationId(),
                message,
                savedApp.getStatus(),
                LocalDateTime.now()
        );
    }
}