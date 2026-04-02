package com.loancore360.m22.service.impl;

import com.loancore360.m22.constant.DocumentType;
import com.loancore360.m22.constant.VerificationStatus;
import com.loancore360.m22.dto.request.DocumentVerificationRequest;
import com.loancore360.m22.dto.response.LoanDocumentResponse;
import com.loancore360.m22.entity.LoanApplication;
import com.loancore360.m22.entity.LoanDocument;
import com.loancore360.m22.exception.ResourceNotFoundException;
import com.loancore360.m22.repository.LoanApplicationRepository;
import com.loancore360.m22.repository.LoanDocumentRepository;
import com.loancore360.m22.service.FileStorageService;
import com.loancore360.m22.service.LoanDocumentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class LoanDocumentServiceImpl implements LoanDocumentService {

    private final LoanDocumentRepository documentRepository;
    private final LoanApplicationRepository applicationRepository;
    private final FileStorageService fileStorageService;

    @Override
    @Transactional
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
    public List<LoanDocumentResponse> getDocumentsByApplication(Long applicationId) {
        findApplicationById(applicationId);
        return documentRepository.findByLoanApplicationApplicationId(applicationId).stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public LoanDocumentResponse getDocumentById(Long applicationId, Long documentId) {
        return toResponse(findDocumentById(applicationId, documentId));
    }

    @Override
    public Resource downloadDocument(Long applicationId, Long documentId) {
        LoanDocument doc = findDocumentById(applicationId, documentId);
        return fileStorageService.loadAsResource(doc.getFileUri());
    }

    @Override
    @Transactional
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
    public void deleteDocument(Long applicationId, Long documentId) {
        LoanDocument doc = findDocumentById(applicationId, documentId);
        fileStorageService.delete(doc.getFileUri());
        documentRepository.delete(doc);
        log.info("Deleted document {} from application {}", documentId, applicationId);
    }

    @Override
    public List<LoanDocumentResponse> getDocumentsByType(Long applicationId, DocumentType documentType) {
        findApplicationById(applicationId);
        return documentRepository.findByLoanApplicationApplicationIdAndDocumentType(applicationId, documentType)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<LoanDocumentResponse> getPendingDocuments(Long applicationId) {
        findApplicationById(applicationId);
        return documentRepository.findByLoanApplicationApplicationIdAndVerificationStatus(
                        applicationId, VerificationStatus.PENDING)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<LoanDocumentResponse> getAllDocuments() {
        return documentRepository.findAll().stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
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
}
