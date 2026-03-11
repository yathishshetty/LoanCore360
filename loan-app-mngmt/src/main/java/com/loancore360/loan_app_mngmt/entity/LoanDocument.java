package com.loancore360.loan_app_mngmt.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "loan_documents")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class LoanDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long documentId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id", nullable = false)
    private LoanApplication application;

    private String documentType; // e.g., "KYC_ID", "ADDRESS_PROOF"

    private String fileUri; // The path on your C: drive where the file is stored

    private LocalDateTime uploadedDate = LocalDateTime.now();

    private String verificationStatus = "PENDING";
}