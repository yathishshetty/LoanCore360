package com.loancore360.loan_app_mngmt.controller;

import com.loancore360.loan_app_mngmt.dto.LoanApplicationRequest;
import com.loancore360.loan_app_mngmt.dto.OnboardingResponse;
import com.loancore360.loan_app_mngmt.entity.LoanApplication;
import com.loancore360.loan_app_mngmt.entity.LoanDocument;
import com.loancore360.loan_app_mngmt.repository.LoanApplicationRepository;
import com.loancore360.loan_app_mngmt.repository.LoanDocumentRepository;
import com.loancore360.loan_app_mngmt.service.FileStorageService;
import com.loancore360.loan_app_mngmt.service.OnboardingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/onboarding")
@RequiredArgsConstructor
public class OnboardingController {

    private final OnboardingService onboardingService;
    private final FileStorageService fileStorageService;
    private final LoanDocumentRepository loanDocumentRepository;
    private final LoanApplicationRepository loanApplicationRepository;
    @GetMapping("/application/{id}")
    public ResponseEntity<LoanApplication> getApplication(@PathVariable Long id) {
        return loanApplicationRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
    @PostMapping(value = "/apply", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<OnboardingResponse> submitApplication(
            @RequestPart("loanData") @Valid LoanApplicationRequest request,
            @RequestPart("kycFile") MultipartFile file) {

        // 1. Process Customer and Loan Application logic
        OnboardingResponse response = onboardingService.processOnboarding(request);

        // 2. Physical File Saving
        String filePath = fileStorageService.storeFile(file);

        // 3. Save Document Record in Database
        // We find the application we just created using the ID from the response
        LoanApplication currentApp = loanApplicationRepository.findById(response.applicationId())
                .orElseThrow(() -> new RuntimeException("Application not found"));

        LoanDocument doc = new LoanDocument();
        doc.setApplication(currentApp);
        doc.setDocumentType("KYC_ID"); // You can also make this dynamic
        doc.setFileUri(filePath);
        doc.setUploadedDate(LocalDateTime.now());
        doc.setVerificationStatus("PENDING");

        loanDocumentRepository.save(doc);

        return ResponseEntity.ok(response);
    }
}