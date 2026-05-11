package com.loanAccountandDisbursement.repository;

import com.loanAccountandDisbursement.entity.LoanAccount;
import com.loanAccountandDisbursement.enums.LoanStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.Optional;

@Repository
public interface LoanAccountRepository extends JpaRepository<LoanAccount, Long> {
    Optional<LoanAccount> findByApplicationId(Long applicationId);

    // ── Analytics queries ─────────────────────────────────────────────────────
    long countByStatus(LoanStatus status);

    @Query("SELECT COALESCE(SUM(la.sanctionedAmount), 0) FROM LoanAccount la WHERE la.status = :status")
    BigDecimal sumSanctionedAmountByStatus(@Param("status") LoanStatus status);

    @Query("SELECT COALESCE(SUM(la.sanctionedAmount), 0) FROM LoanAccount la WHERE la.status IN ('ACTIVE', 'NPA')")
    BigDecimal sumTotalPortfolioOutstanding();

    @Query(value = """
            SELECT COALESCE(SUM(la.sanctioned_amount - COALESCE(rp.paid, 0)), 0)
            FROM loan_account la
            LEFT JOIN (
                SELECT loan_account_id, SUM(amount) as paid
                FROM repayment WHERE component = 'PRINCIPAL' AND status = 'SUCCESS'
                GROUP BY loan_account_id
            ) rp ON la.loan_account_id = rp.loan_account_id
            WHERE la.status = 'ACTIVE'
            """, nativeQuery = true)
    BigDecimal computeTotalOutstandingPrincipal();

    @Query(value = """
            SELECT COALESCE(SUM(la.sanctioned_amount - COALESCE(rp.paid, 0)), 0)
            FROM loan_account la
            INNER JOIN delinquency_records dr ON la.loan_account_id = dr.loan_account_id
            LEFT JOIN (
                SELECT loan_account_id, SUM(amount) as paid
                FROM repayment WHERE component = 'PRINCIPAL' AND status = 'SUCCESS'
                GROUP BY loan_account_id
            ) rp ON la.loan_account_id = rp.loan_account_id
            WHERE la.status = 'ACTIVE' AND dr.days_past_due > :dpd
            """, nativeQuery = true)
    BigDecimal computeOutstandingByDpdGreaterThan(@Param("dpd") int dpd);
}