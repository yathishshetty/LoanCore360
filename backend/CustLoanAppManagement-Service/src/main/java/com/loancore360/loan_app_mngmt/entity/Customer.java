package com.loancore360.loan_app_mngmt.entity;

import com.loancore360.loan_app_mngmt.constant.CustomerSegment;
import com.loancore360.loan_app_mngmt.constant.KYCStatus;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "customers")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long customerId;

    @Column(nullable = false)
    private String name;

    private LocalDate dob;

    @Column(unique = true, nullable = false)
    private String contactInfo; // Stores Email or Phone

    @Enumerated(EnumType.STRING)
    private KYCStatus kycStatus = KYCStatus.PENDING;

    @Enumerated(EnumType.STRING)
    private CustomerSegment segment;

    private String status = "ACTIVE"; // ACTIVE or INACTIVE
}