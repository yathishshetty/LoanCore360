package com.loancore360.m22.service.impl;

import com.loancore360.m22.constant.DocumentType;
import com.loancore360.m22.constant.LoanApplicationStatus;
import com.loancore360.m22.constant.VerificationStatus;
import com.loancore360.m22.dto.request.DocumentVerificationRequest;
import com.loancore360.m22.dto.response.LoanDocumentResponse;
import com.loancore360.m22.entity.LoanApplication;
import com.loancore360.m22.entity.LoanDocument;
import com.loancore360.m22.exception.BusinessException;
import com.loancore360.m22.exception.ResourceNotFoundException;
import com.loancore360.m22.repository.LoanApplicationRepository;
import com.loancore360.m22.repository.LoanDocumentRepository;
import com.loancore360.m22.service.FileStorageService;
import com.loancore360.m22.service.LoanDocumentService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class LoanDocumentServiceImpl implements LoanDocumentService {

    private static final String SERVICE_NAME = "loanDocumentService";

    private final LoanDocumentRepository documentRepository;
    private final LoanApplicationRepository applicationRepository;
    private final FileStorageService fileStorageService;

    @Override
    @Transactional
    @CircuitBreaker(name = SERVICE_NAME, fallbackMethod = "uploadDocumentFallback")
    public LoanDocumentResponse uploadDocument(Long applicationId, DocumentType documentType, MultipartFile file) {
        LoanApplication application = findApplicationById(applicationId);
        String fileUri = fileStorageService.store(file, applicationId);

        LoanDocument doc = LoanDocument.builder()
                .loanApplication(application)
                .documentType(documentType)
                .fileUri(fileUri)
                .originalFileName(file.getOriginalFilename())
                .contentType(file.getContentType())
                .fileSize(file.getSize())
                .uploadedDate(LocalDateTime.now())
                .verificationStatus(VerificationStatus.PENDING)
                .build();

        LoanDocument saved = documentRepository.save(doc);
        log.info("Uploaded document {} for application {}", saved.getDocumentId(), applicationId);
        return toResponse(saved);
    }

    @Override
    @CircuitBreaker(name = SERVICE_NAME, fallbackMethod = "getDocumentsByApplicationFallback")
    @Retry(name = SERVICE_NAME)
    public List<LoanDocumentResponse> getDocumentsByApplication(Long applicationId) {
        findApplicationById(applicationId);
        return documentRepository.findByLoanApplicationApplicationId(applicationId).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @CircuitBreaker(name = SERVICE_NAME, fallbackMethod = "getDocumentByIdFallback")
    @Retry(name = SERVICE_NAME)
    public LoanDocumentResponse getDocumentById(Long applicationId, Long documentId) {
        return toResponse(findDocumentById(applicationId, documentId));
    }

    @Override
    @CircuitBreaker(name = SERVICE_NAME, fallbackMethod = "downloadDocumentFallback")
    public Resource downloadDocument(Long applicationId, Long documentId) {
        LoanDocument doc = findDocumentById(applicationId, documentId);
        return fileStorageService.loadAsResource(doc.getFileUri());
    }

    @Override
    @Transactional
    @CircuitBreaker(name = SERVICE_NAME, fallbackMethod = "verifyDocumentFallback")
    public LoanDocumentResponse verifyDocument(Long applicationId, Long documentId, DocumentVerificationRequest request) {
        LoanDocument doc = findDocumentById(applicationId, documentId);
        doc.setVerificationStatus(request.verificationStatus());
        doc.setVerificationRemarks(request.verificationRemarks());
        doc.setVerifiedDate(LocalDateTime.now());
        log.info("Document {} verification status set to {}", documentId, request.verificationStatus());
        return toResponse(documentRepository.save(doc));
    }

    @Override
    @Transactional
    @CircuitBreaker(name = SERVICE_NAME, fallbackMethod = "deleteDocumentFallback")
    public void deleteDocument(Long applicationId, Long documentId) {
        LoanDocument doc = findDocumentById(applicationId, documentId);
        // Documents can only be removed while the parent application is still
        // editable (DRAFT). Once it's been pushed to the bank (SUBMITTED /
        // UNDER_REVIEW / APPROVED / REJECTED) the docs become part of the
        // audit trail and must not disappear.
        LoanApplicationStatus status = doc.getLoanApplication().getStatus();
        if (status != LoanApplicationStatus.DRAFT) {
            throw new BusinessException(
                    "Documents can only be deleted while the application is in DRAFT. " +
                            "Current status: " + status);
        }
        fileStorageService.delete(doc.getFileUri());
        documentRepository.delete(doc);
        log.info("Deleted document {} from application {}", documentId, applicationId);
    }

    @Override
    @CircuitBreaker(name = SERVICE_NAME, fallbackMethod = "getDocumentsByTypeFallback")
    @Retry(name = SERVICE_NAME)
    public List<LoanDocumentResponse> getDocumentsByType(Long applicationId, DocumentType documentType) {
        findApplicationById(applicationId);
        return documentRepository.findByLoanApplicationApplicationIdAndDocumentType(applicationId, documentType)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @CircuitBreaker(name = SERVICE_NAME, fallbackMethod = "getPendingDocumentsFallback")
    @Retry(name = SERVICE_NAME)
    public List<LoanDocumentResponse> getPendingDocuments(Long applicationId) {
        findApplicationById(applicationId);
        return documentRepository.findByLoanApplicationApplicationIdAndVerificationStatus(
                        applicationId, VerificationStatus.PENDING)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @CircuitBreaker(name = SERVICE_NAME, fallbackMethod = "getAllDocumentsFallback")
    @Retry(name = SERVICE_NAME)
    public List<LoanDocumentResponse> getAllDocuments() {
        return documentRepository.findAll().stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @CircuitBreaker(name = SERVICE_NAME, fallbackMethod = "getAllPendingDocumentsFallback")
    @Retry(name = SERVICE_NAME)
    public List<LoanDocumentResponse> getAllPendingDocuments() {
        return documentRepository.findByVerificationStatus(VerificationStatus.PENDING)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    private LoanApplication findApplicationById(Long applicationId) {
        return applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Loan application not found: " + applicationId));
    }

    private LoanDocument findDocumentById(Long applicationId, Long documentId) {
        return documentRepository.findByDocumentIdAndLoanApplicationApplicationId(documentId, applicationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Document " + documentId + " not found for application " + applicationId));
    }

    private LoanDocumentResponse toResponse(LoanDocument doc) {
        return new LoanDocumentResponse(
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
        );
    }

    // ─── CIRCUIT BREAKER FALLBACK METHODS ────────────────────────────────────

    private LoanDocumentResponse uploadDocumentFallback(Long applicationId, DocumentType documentType, MultipartFile file, Throwable t) {
        log.error("Circuit breaker triggered for uploadDocument [app={}]: {}", applicationId, t.getMessage());
        throw new BusinessException("Document service is temporarily unavailable. Please try again later.");
    }

    private List<LoanDocumentResponse> getDocumentsByApplicationFallback(Long applicationId, Throwable t) {
        log.error("Circuit breaker triggered for getDocumentsByApplication [{}]: {}", applicationId, t.getMessage());
        return Collections.emptyList();
    }

    private LoanDocumentResponse getDocumentByIdFallback(Long applicationId, Long documentId, Throwable t) {
        log.error("Circuit breaker triggered for getDocumentById [app={}, doc={}]: {}", applicationId, documentId, t.getMessage());
        throw new BusinessException("Document service is temporarily unavailable. Please try again later.");
    }

    private Resource downloadDocumentFallback(Long applicationId, Long documentId, Throwable t) {
        log.error("Circuit breaker triggered for downloadDocument [app={}, doc={}]: {}", applicationId, documentId, t.getMessage());
        throw new BusinessException("Document download service is temporarily unavailable. Please try again later.");
    }

    private LoanDocumentResponse verifyDocumentFallback(Long applicationId, Long documentId, DocumentVerificationRequest request, Throwable t) {
        log.error("Circuit breaker triggered for verifyDocument [app={}, doc={}]: {}", applicationId, documentId, t.getMessage());
        throw new BusinessException("Document service is temporarily unavailable. Please try again later.");
    }

    private void deleteDocumentFallback(Long applicationId, Long documentId, Throwable t) {
        log.error("Circuit breaker triggered for deleteDocument [app={}, doc={}]: {}", applicationId, documentId, t.getMessage());
        throw new BusinessException("Document service is temporarily unavailable. Please try again later.");
    }

    private List<LoanDocumentResponse> getDocumentsByTypeFallback(Long applicationId, DocumentType documentType, Throwable t) {
        log.error("Circuit breaker triggered for getDocumentsByType [app={}, type={}]: {}", applicationId, documentType, t.getMessage());
        return Collections.emptyList();
    }

    private List<LoanDocumentResponse> getPendingDocumentsFallback(Long applicationId, Throwable t) {
        log.error("Circuit breaker triggered for getPendingDocuments [{}]: {}", applicationId, t.getMessage());
        return Collections.emptyList();
    }

    private List<LoanDocumentResponse> getAllDocumentsFallback(Throwable t) {
        log.error("Circuit breaker triggered for getAllDocuments: {}", t.getMessage());
        return Collections.emptyList();
    }

    private List<LoanDocumentResponse> getAllPendingDocumentsFallback(Throwable t) {
        log.error("Circuit breaker triggered for getAllPendingDocuments: {}", t.getMessage());
        return Collections.emptyList();
    }
}
