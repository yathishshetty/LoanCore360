package com.loancore360.loan_app_mngmt.entity;

import com.loancore360.loan_app_mngmt.constant.CustomerSegment;
import com.loancore360.loan_app_mngmt.constant.CustomerStatus;
import com.loancore360.loan_app_mngmt.constant.KYCStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long customerId;

    private String name;

    private LocalDate dob;

    private String contactInfo;

    @Enumerated(EnumType.STRING)
    private KYCStatus kycStatus;

    @Enumerated(EnumType.STRING)
    private CustomerSegment segment;

    @Enumerated(EnumType.STRING)
    private CustomerStatus customerStatus = CustomerStatus.ACTIVE;
}