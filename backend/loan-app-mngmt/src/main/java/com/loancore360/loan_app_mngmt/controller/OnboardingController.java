package com.loancore360.loan_app_mngmt.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.loancore360.loan_app_mngmt.dto.LoanApplicationRequest;
import com.loancore360.loan_app_mngmt.dto.OnboardingResponse;
import com.loancore360.loan_app_mngmt.entity.LoanApplication;
import com.loancore360.loan_app_mngmt.service.OnboardingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/onboarding")
@RequiredArgsConstructor
@Slf4j
public class OnboardingController {

    private final OnboardingService onboardingService;
    private final ObjectMapper objectMapper; // injected

    @GetMapping("/application/{id}")
    public ResponseEntity<LoanApplication> getApplication(@PathVariable Long id) {
        return onboardingService.getApplicationById(id);
    }

    @PostMapping(value = "/apply", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<OnboardingResponse> submitApplication(
            @RequestPart("loanData") String loanDataJson,
            @RequestParam("loanDocument") MultipartFile loanDocument
    ) throws JsonProcessingException {

        log.info("Received apply request: loanDocument={}, size={} bytes",
                loanDocument != null ? loanDocument.getOriginalFilename() : "null",
                loanDocument != null ? loanDocument.getSize() : -1
        );

        // Parse JSON explicitly (more reliable across clients)
        LoanApplicationRequest request = objectMapper.readValue(loanDataJson, LoanApplicationRequest.class);

        // Validate request with JSR-380 after mapping (optional, if you want manual validation)
        // Set<ConstraintViolation<LoanApplicationRequest>> violations = validator.validate(request);
        // if (!violations.isEmpty()) { ... }

        return ResponseEntity.ok(onboardingService.processOnboarding(request, loanDocument));
    }

    // ---- Debug endpoint to verify received parts quickly ----
    @PostMapping(value = "/debug", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<String> debug(
            @RequestPart(value = "loanData", required = false) String loanData,
            @RequestParam(value = "loanDocument", required = false) MultipartFile loanDocument
    ) {
        String fileInfo = (loanDocument == null)
                ? "null"
                : (loanDocument.getOriginalFilename() + " (" + loanDocument.getSize() + " bytes)");
        String jsonInfo = (loanData == null) ? "null" : loanData;
        String msg = "loanDocument=" + fileInfo + ", loanData=" + (jsonInfo.length() > 120 ? jsonInfo.substring(0, 120) + "..." : jsonInfo);
        log.info("/debug received -> {}", msg);
        return ResponseEntity.ok(msg);
    }
}