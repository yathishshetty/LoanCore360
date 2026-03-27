package com.loancore360.loan_app_mngmt.Service;

import com.loancore360.loan_app_mngmt.constant.CustomerSegment;
import com.loancore360.loan_app_mngmt.constant.CustomerStatus;
import com.loancore360.loan_app_mngmt.constant.KYCStatus;
import com.loancore360.loan_app_mngmt.constant.LoanApplicationStatus;
import com.loancore360.loan_app_mngmt.dto.LoanApplicationRequest;
import com.loancore360.loan_app_mngmt.dto.OnboardingResponse;
import com.loancore360.loan_app_mngmt.entity.Customer;
import com.loancore360.loan_app_mngmt.exception.BusinessException;
import com.loancore360.loan_app_mngmt.repository.CustomerRepository;
import com.loancore360.loan_app_mngmt.repository.LoanApplicationRepository;
import com.loancore360.loan_app_mngmt.repository.LoanDocumentRepository;
import com.loancore360.loan_app_mngmt.service.FileStorageService;
import com.loancore360.loan_app_mngmt.service.OnboardingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OnboardingServiceTest {

    @Mock private CustomerRepository customerRepository;
    @Mock private LoanApplicationRepository loanApplicationRepository;
    @Mock private LoanDocumentRepository loanDocumentRepository;
    @Mock private FileStorageService fileStorageService;
    @Mock private MultipartFile mockFile;

    @InjectMocks
    private OnboardingService onboardingService;

    private LoanApplicationRequest validRequest;

    @BeforeEach
    void setUp() {
        validRequest = new LoanApplicationRequest(
                "Test User",
                LocalDate.now().minusYears(25),
                "test@loancore.com",
                CustomerSegment.RETAIL,
                KYCStatus.YES,
                1,
                new BigDecimal("10000"),
                24
        );
    }
    @Test
    void testProcessOnboarding_Success() {
        Customer mockCustomer = new Customer();
        mockCustomer.setCustomerId(1L);
        mockCustomer.setCustomerStatus(CustomerStatus.ACTIVE);
        mockCustomer.setDob(validRequest.dob());
        mockCustomer.setKycStatus(KYCStatus.YES);
        when(customerRepository.findByContactInfo(any())).thenReturn(Optional.empty());
        when(customerRepository.save(any(Customer.class))).thenReturn(mockCustomer);
        when(fileStorageService.storeFile(any())).thenReturn("/uploads/test.pdf");
        OnboardingResponse response = onboardingService.processOnboarding(validRequest, mockFile);
        assertNotNull(response);
        assertEquals(LoanApplicationStatus.SUBMITTED, response.status());
        verify(loanApplicationRepository, times(1)).save(any());
    }

    @Test
    void testProcessOnboarding_ThrowsException_ForBlacklistedCustomer() {
        Customer blacklistedCustomer = new Customer();
        blacklistedCustomer.setCustomerStatus(CustomerStatus.BLACKLISTED);
        when(customerRepository.findByContactInfo(any())).thenReturn(Optional.of(blacklistedCustomer));
        when(customerRepository.save(any())).thenReturn(blacklistedCustomer);
        BusinessException exception = assertThrows(BusinessException.class, () ->
                onboardingService.processOnboarding(validRequest, mockFile)
        );
        assertTrue(exception.getMessage().contains("blacklisted"));
        verify(loanApplicationRepository, never()).save(any());
    }
    @Test
    void testProcessOnboarding_ThrowsException_ForUnderage() {
        LoanApplicationRequest underageRequest = new LoanApplicationRequest(
                "Minor", LocalDate.now().minusYears(16), "minor@test.com",
                CustomerSegment.RETAIL, KYCStatus.YES, 1, new BigDecimal(500), 12
        );
        Customer underageCustomer = new Customer();
        underageCustomer.setDob(underageRequest.dob());
        when(customerRepository.findByContactInfo(any())).thenReturn(Optional.empty());
        when(customerRepository.save(any())).thenReturn(underageCustomer);
        assertThrows(BusinessException.class, () ->
                onboardingService.processOnboarding(underageRequest, mockFile)
        );
    }
}