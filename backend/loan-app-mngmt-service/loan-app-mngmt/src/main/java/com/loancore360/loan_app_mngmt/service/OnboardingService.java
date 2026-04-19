package com.loancore360.loan_app_mngmt.service;

import com.loancore360.loan_app_mngmt.constant.*;
import com.loancore360.loan_app_mngmt.dto.LoanApplicationRequest;
import com.loancore360.loan_app_mngmt.dto.OnboardingResponse;
import com.loancore360.loan_app_mngmt.entity.*;
import com.loancore360.loan_app_mngmt.exception.BusinessException;
import com.loancore360.loan_app_mngmt.repository.*;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.time.*;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class OnboardingService {

    private final CustomerRepository customerRepository;
    private final LoanApplicationRepository loanApplicationRepository;
    private final LoanDocumentRepository loanDocumentRepository;
    private final FileStorageService fileStorageService;

    @Transactional
    public OnboardingResponse processOnboarding(LoanApplicationRequest request, MultipartFile file) {

        // CUSTOMER DEDUPLICATION
        Customer customer = customerRepository.findByContactInfo(request.contactInfo())
                .map(existingCustomer -> {
                    existingCustomer.setName(request.name());
                    existingCustomer.setKycStatus(request.kycStatus());
                    return customerRepository.save(existingCustomer);
                })
                .orElseGet(() -> {
                    Customer newCustomer = new Customer();
                    newCustomer.setName(request.name());
                    newCustomer.setDob(request.dob());
                    newCustomer.setContactInfo(request.contactInfo());
                    newCustomer.setSegment(request.segment());
                    newCustomer.setKycStatus(request.kycStatus());
                    newCustomer.setCustomerStatus(CustomerStatus.ACTIVE);
                    return customerRepository.save(newCustomer);
                });

        if (customer.getCustomerStatus() == CustomerStatus.BLACKLISTED) {
            throw new BusinessException("Onboarding Blocked: Customer is currently blacklisted in the system.");
        }

        int age = Period.between(customer.getDob(), LocalDate.now()).getYears();
        if (age < 18) {
            throw new BusinessException("Eligibility Failed: Applicant must be 18 years or older.");
        }

        LoanApplicationStatus finalStatus = LoanApplicationStatus.SUBMITTED;
        String message = "Loan application submitted successfully!";

        if (customer.getKycStatus() == KYCStatus.NO) {
            throw new BusinessException("Eligibility Failed: KYC verification is mandatory for loan submission.");
        }

        //CREATE LOAN APPLICATION
        LoanApplication application = new LoanApplication();
        application.setCustomer(customer);
        application.setProductId(request.productId());
        application.setRequestedAmount(request.requestedAmount());
        application.setTenureMonths(request.tenureMonths());
        application.setApplicationDate(LocalDateTime.now());
        application.setLoanApplicationStatus(finalStatus);

        loanApplicationRepository.save(application);

        // 5. HANDLE DOCUMENT UPLOAD
        String filePath = fileStorageService.storeFile(file);
        LoanDocument document = new LoanDocument();
        document.setApplication(application);
        document.setDocumentType("LOAN_DOCUMENT");
        document.setFileUri(filePath);
        document.setUploadedDate(LocalDateTime.now());
        document.setVerificationStatus(VerificationStatus.PENDING);

        loanDocumentRepository.save(document);

        return new OnboardingResponse(
                customer.getCustomerId(),
                application.getApplicationId(),
                message,
                application.getLoanApplicationStatus(),
                LocalDateTime.now()
        );
    }

    public ResponseEntity<LoanApplication> getApplicationById(Long id) {
        return loanApplicationRepository.findById(id)
                .map(ResponseEntity::ok) // If found, return 200 OK with the application
                .orElse(ResponseEntity.notFound().build()); // If not found, return 404 Not Found
    }
}