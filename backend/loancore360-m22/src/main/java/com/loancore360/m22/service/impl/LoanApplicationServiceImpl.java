package com.loancore360.m22.service.impl;

import com.loancore360.m22.constant.*;
import com.loancore360.m22.dto.request.*;
import com.loancore360.m22.dto.response.*;
import com.loancore360.m22.entity.Customer;
import com.loancore360.m22.entity.LoanApplication;
import com.loancore360.m22.exception.BusinessException;
import com.loancore360.m22.exception.ResourceNotFoundException;
import com.loancore360.m22.repository.CustomerRepository;
import com.loancore360.m22.repository.LoanApplicationRepository;
import com.loancore360.m22.repository.LoanDocumentRepository;
import com.loancore360.m22.service.LoanApplicationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.Period;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class LoanApplicationServiceImpl implements LoanApplicationService {

    private final LoanApplicationRepository applicationRepository;
    private final CustomerRepository customerRepository;
    private final LoanDocumentRepository documentRepository;

    @Override
    @Transactional
    public LoanApplicationResponse createApplication(LoanApplicationRequest request) {
        Customer customer = customerRepository.findById(request.customerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + request.customerId()));

        if (customer.getCustomerStatus() == CustomerStatus.BLACKLISTED) {
            throw new BusinessException("Blacklisted customer cannot apply for loans");
        }
        if (customer.getCustomerStatus() == CustomerStatus.CLOSED) {
            throw new BusinessException("Closed customer account cannot apply for loans");
        }

        LoanApplication app = LoanApplication.builder()
                .customer(customer)
                .productId(request.productId())
                .requestedAmount(request.requestedAmount())
                .tenureMonths(request.tenureMonths())
                .applicationDate(LocalDateTime.now())
                .status(LoanApplicationStatus.DRAFT)
                .remarks(request.remarks())
                .build();

        LoanApplication saved = applicationRepository.save(app);
        log.info("Created loan application {} for customer {}", saved.getApplicationId(), request.customerId());
        return toResponse(saved);
    }

    @Override
    public List<LoanApplicationResponse> getAllApplications() {
        return applicationRepository.findAll().stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public LoanApplicationResponse getApplicationById(Long id) {
        return toResponse(findById(id));
    }

    @Override
    public List<LoanApplicationResponse> getApplicationsByCustomer(Long customerId) {
        customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerId));
        return applicationRepository.findByCustomerOrderByDateDesc(customerId).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<LoanApplicationResponse> getApplicationsByStatus(LoanApplicationStatus status) {
        return applicationRepository.findByStatus(status).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<LoanApplicationResponse> getApplicationsByProduct(Long productId) {
        return applicationRepository.findByProductId(productId).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<LoanApplicationResponse> getApplicationsByDateRange(LocalDate from, LocalDate to) {
        if (from.isAfter(to)) {
            throw new BusinessException("'from' date must not be after 'to' date");
        }
        return applicationRepository.findByApplicationDateBetween(
                        from.atStartOfDay(), to.atTime(LocalTime.MAX))
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<LoanApplicationResponse> getApplicationsByAmountRange(BigDecimal min, BigDecimal max) {
        if (min.compareTo(max) > 0) {
            throw new BusinessException("min amount must not exceed max amount");
        }
        return applicationRepository.findByRequestedAmountBetween(min, max).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public LoanApplicationResponse updateApplication(Long id, LoanApplicationUpdateRequest request) {
        LoanApplication app = findById(id);
        if (app.getStatus() != LoanApplicationStatus.DRAFT) {
            throw new BusinessException("Only DRAFT applications can be updated. Current status: " + app.getStatus());
        }
        if (request.productId() != null) app.setProductId(request.productId());
        if (request.requestedAmount() != null) app.setRequestedAmount(request.requestedAmount());
        if (request.tenureMonths() != null) app.setTenureMonths(request.tenureMonths());
        if (request.remarks() != null) app.setRemarks(request.remarks());
        return toResponse(applicationRepository.save(app));
    }

    @Override
    @Transactional
    public LoanApplicationResponse submitApplication(Long id) {
        LoanApplication app = findById(id);
        if (app.getStatus() != LoanApplicationStatus.DRAFT) {
            throw new BusinessException("Only DRAFT applications can be submitted. Current status: " + app.getStatus());
        }
        app.setStatus(LoanApplicationStatus.SUBMITTED);
        log.info("Application {} submitted", id);
        return toResponse(applicationRepository.save(app));
    }

    @Override
    @Transactional
    public LoanApplicationResponse updateApplicationStatus(Long id, StatusUpdateRequest request) {
        LoanApplication app = findById(id);
        LoanApplicationStatus current = app.getStatus();
        LoanApplicationStatus next = request.status();

        validateTransition(current, next);

        app.setStatus(next);
        if (request.remarks() != null) app.setRemarks(request.remarks());
        log.info("Application {} status changed from {} to {}", id, current, next);
        return toResponse(applicationRepository.save(app));
    }

    @Override
    @Transactional
    public LoanApplicationResponse updateRemarks(Long id, String remarks) {
        LoanApplication app = findById(id);
        app.setRemarks(remarks);
        return toResponse(applicationRepository.save(app));
    }

    @Override
    @Transactional
    public void deleteApplication(Long id) {
        LoanApplication app = findById(id);
        if (app.getStatus() != LoanApplicationStatus.DRAFT) {
            throw new BusinessException("Only DRAFT applications can be deleted. Current status: " + app.getStatus());
        }
        applicationRepository.delete(app);
        log.info("Deleted application {}", id);
    }

    @Override
    public EligibilityResponse checkEligibility(Long id) {
        LoanApplication app = findById(id);
        Customer customer = app.getCustomer();
        List<String> failures = new ArrayList<>();

        if (customer.getCustomerStatus() == CustomerStatus.BLACKLISTED) {
            failures.add("Customer is blacklisted");
        }
        if (customer.getCustomerStatus() == CustomerStatus.CLOSED) {
            failures.add("Customer account is closed");
        }
        if (customer.getKycStatus() != KYCStatus.VERIFIED) {
            failures.add("KYC not verified (status: " + customer.getKycStatus() + ")");
        }
        int age = Period.between(customer.getDob(), LocalDate.now()).getYears();
        if (age < 18) failures.add("Customer must be 18+ years old");
        if (age > 70) failures.add("Customer exceeds maximum eligible age of 70");
        if (app.getRequestedAmount().compareTo(BigDecimal.valueOf(1000)) < 0) {
            failures.add("Requested amount is below minimum threshold of 1000");
        }
        if (app.getTenureMonths() < 1 || app.getTenureMonths() > 360) {
            failures.add("Tenure must be between 1 and 360 months");
        }
        long docCount = documentRepository.countByLoanApplicationApplicationId(id);
        if (docCount == 0) {
            failures.add("At least one supporting document must be uploaded");
        }

        boolean eligible = failures.isEmpty();
        return new EligibilityResponse(eligible, failures,
                eligible ? "Application is eligible for processing" : "Application has eligibility issues");
    }

    @Override
    public Map<String, Object> getApplicationStatistics() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("total", applicationRepository.count());
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (LoanApplicationStatus s : LoanApplicationStatus.values()) {
            byStatus.put(s.name(), applicationRepository.countByStatus(s));
        }
        stats.put("byStatus", byStatus);
        return stats;
    }

    @Override
    public List<LoanDocumentResponse> getDocumentsByApplication(Long id) {
        findById(id);
        return documentRepository.findByLoanApplicationApplicationId(id).stream()
                .map(doc -> new LoanDocumentResponse(
                        doc.getDocumentId(),
                        doc.getLoanApplication().getApplicationId(),
                        doc.getDocumentType().name(),
                        doc.getFileUri(),
                        doc.getOriginalFileName(),
                        doc.getContentType(),
                        doc.getFileSize(),
                        doc.getUploadedDate(),
                        doc.getVerificationStatus().name(),
                        doc.getVerificationRemarks(),
                        doc.getVerifiedDate()
                ))
                .collect(Collectors.toList());
    }

    private LoanApplication findById(Long id) {
        return applicationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Loan application not found: " + id));
    }

    private void validateTransition(LoanApplicationStatus current, LoanApplicationStatus next) {
        Map<LoanApplicationStatus, List<LoanApplicationStatus>> allowed = Map.of(
                LoanApplicationStatus.DRAFT, List.of(LoanApplicationStatus.SUBMITTED),
                LoanApplicationStatus.SUBMITTED, List.of(LoanApplicationStatus.UNDER_REVIEW, LoanApplicationStatus.REJECTED),
                LoanApplicationStatus.UNDER_REVIEW, List.of(LoanApplicationStatus.APPROVED, LoanApplicationStatus.REJECTED, LoanApplicationStatus.SUBMITTED),
                LoanApplicationStatus.APPROVED, Collections.emptyList(),
                LoanApplicationStatus.REJECTED, Collections.emptyList()
        );
        List<LoanApplicationStatus> permittedNextStates = allowed.getOrDefault(current, Collections.emptyList());
        if (!permittedNextStates.contains(next)) {
            throw new BusinessException("Invalid status transition from " + current + " to " + next +
                    ". Allowed: " + permittedNextStates);
        }
    }

    private LoanApplicationResponse toResponse(LoanApplication app) {
        return new LoanApplicationResponse(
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
        );
    }
}
