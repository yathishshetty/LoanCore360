package com.loancore360.loan_app_mngmt.service;

import com.loancore360.loan_app_mngmt.constant.*;
import com.loancore360.loan_app_mngmt.dto.LoanApplicationRequest;
import com.loancore360.loan_app_mngmt.dto.OnboardingResponse;
import com.loancore360.loan_app_mngmt.entity.*;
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
        // 1. Setup Customer
        Customer customer = new Customer();
        customer.setName(request.name());
        customer.setDob(request.dob());
        customer.setContactInfo(request.contactInfo());
        customer.setSegment(request.segment());
        customer.setKycStatus(request.kycStatus());
        customer.setCustomerStatus(CustomerStatus.ACTIVE);

        customer = customerRepository.save(customer);

        // 2. Logic: Age and KYC Check
        int age = Period.between(customer.getDob(), LocalDate.now()).getYears();
        LoanApplicationStatus finalStatus;
        String message;

        // Check if Age >= 18 AND KYC is YES
        if (age >= 18 && customer.getKycStatus() == KYCStatus.YES) {
            finalStatus = LoanApplicationStatus.SUBMITTED;
            message = "Loan application submitted successfully!";
        } else {
            finalStatus = LoanApplicationStatus.REJECTED;
            message = "Loan Rejected: Must be 18+ and have KYC verified (YES).";
        }

        // 3. Create Loan Application
        LoanApplication application = new LoanApplication();
        application.setCustomer(customer);
        application.setProductId(request.productId());
        application.setRequestedAmount(request.requestedAmount());
        application.setTenureMonths(request.tenureMonths());
        application.setApplicationDate(LocalDateTime.now());
        application.setLoanApplicationStatus(finalStatus);

        loanApplicationRepository.save(application);

        // 4. Handle Document Upload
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

        Optional<LoanApplication> app = loanApplicationRepository.findById(id);

        return app.map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}