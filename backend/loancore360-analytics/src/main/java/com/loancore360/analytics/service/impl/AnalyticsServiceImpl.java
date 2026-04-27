package com.loancore360.analytics.service.impl;

import com.loancore360.analytics.dto.response.*;
import com.loancore360.analytics.enums.DelinquencyBucket;
import com.loancore360.analytics.enums.DisbursementStatus;
import com.loancore360.analytics.enums.LoanAccountStatus;
import com.loancore360.analytics.repository.*;
import com.loancore360.analytics.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
@RequiredArgsConstructor
public class AnalyticsServiceImpl implements AnalyticsService {

    private final LoanAccountRepository loanAccountRepository;
    private final DisbursementRepository disbursementRepository;
    private final RepaymentScheduleRepository repaymentScheduleRepository;
    private final RepaymentRepository repaymentRepository;
    private final DelinquencyRecordRepository delinquencyRecordRepository;
    private final InterestAccrualRepository interestAccrualRepository;

    @Override
    public PortfolioKpiDto getPortfolioKpi() {
        log.debug("Computing Portfolio KPIs");

        long activeCount = loanAccountRepository.countByStatus(LoanAccountStatus.ACTIVE);
        long closedCount = loanAccountRepository.countByStatus(LoanAccountStatus.CLOSED);
        long npaCount = loanAccountRepository.countByStatus(LoanAccountStatus.NPA);

        log.debug("Loan counts - Active: {}, Closed: {}, NPA: {}", activeCount, closedCount, npaCount);

        BigDecimal totalSanctionedActive = nullSafe(loanAccountRepository.sumSanctionedAmountByStatus(LoanAccountStatus.ACTIVE));
        BigDecimal totalSanctionedClosed = nullSafe(loanAccountRepository.sumSanctionedAmountByStatus(LoanAccountStatus.CLOSED));
        BigDecimal totalSanctionedNpa = nullSafe(loanAccountRepository.sumSanctionedAmountByStatus(LoanAccountStatus.NPA));
        BigDecimal totalSanctionedAmount = totalSanctionedActive.add(totalSanctionedClosed).add(totalSanctionedNpa);

        log.debug("Total sanctioned amount: {}", totalSanctionedAmount);

        BigDecimal totalDisbursedAmount = nullSafe(disbursementRepository.sumPostedAmountBetween(
                LocalDate.of(1900, 1, 1), LocalDate.now()));

        BigDecimal totalOutstandingPrincipal = nullSafe(loanAccountRepository.computeTotalOutstandingPrincipal());

        long totalLoans = activeCount + closedCount + npaCount;
        BigDecimal averageLoanSize = BigDecimal.ZERO;
        if (totalLoans > 0 && totalSanctionedAmount.compareTo(BigDecimal.ZERO) > 0) {
            averageLoanSize = totalSanctionedAmount
                    .divide(BigDecimal.valueOf(totalLoans), 2, RoundingMode.HALF_UP);
        }

        log.debug("Portfolio KPI computed - outstanding: {}, average size: {}", totalOutstandingPrincipal, averageLoanSize);

        return PortfolioKpiDto.builder()
                .totalActiveLoans(activeCount)
                .totalClosedLoans(closedCount)
                .totalNpaLoans(npaCount)
                .totalSanctionedAmount(totalSanctionedAmount.setScale(2, RoundingMode.HALF_UP))
                .totalDisbursedAmount(totalDisbursedAmount.setScale(2, RoundingMode.HALF_UP))
                .totalOutstandingPrincipal(totalOutstandingPrincipal.setScale(2, RoundingMode.HALF_UP))
                .averageLoanSize(averageLoanSize)
                .asOfDate(LocalDate.now())
                .build();
    }

    @Override
    public ParKpiDto getParKpi() {
        log.debug("Computing PAR (Portfolio at Risk) KPIs");

        BigDecimal totalPortfolio = nullSafe(loanAccountRepository.sumTotalPortfolioOutstanding());
        log.debug("Total portfolio outstanding: {}", totalPortfolio);

        BigDecimal par30Amount = nullSafe(loanAccountRepository.computeOutstandingByDpdGreaterThan(30));
        BigDecimal par60Amount = nullSafe(loanAccountRepository.computeOutstandingByDpdGreaterThan(60));
        BigDecimal par90Amount = nullSafe(loanAccountRepository.computeOutstandingByDpdGreaterThan(90));

        log.debug("PAR amounts - PAR30: {}, PAR60: {}, PAR90: {}", par30Amount, par60Amount, par90Amount);

        BigDecimal par30Ratio = computeRatio(par30Amount, totalPortfolio);
        BigDecimal par60Ratio = computeRatio(par60Amount, totalPortfolio);
        BigDecimal par90Ratio = computeRatio(par90Amount, totalPortfolio);

        return ParKpiDto.builder()
                .totalPortfolioOutstanding(totalPortfolio.setScale(2, RoundingMode.HALF_UP))
                .par30Amount(par30Amount.setScale(2, RoundingMode.HALF_UP))
                .par30Ratio(par30Ratio)
                .par60Amount(par60Amount.setScale(2, RoundingMode.HALF_UP))
                .par60Ratio(par60Ratio)
                .par90Amount(par90Amount.setScale(2, RoundingMode.HALF_UP))
                .par90Ratio(par90Ratio)
                .asOfDate(LocalDate.now())
                .build();
    }

    @Override
    public NpaKpiDto getNpaKpi() {
        log.debug("Computing NPA KPIs");

        long npaCount = loanAccountRepository.countByStatus(LoanAccountStatus.NPA);
        BigDecimal npaOutstanding = nullSafe(loanAccountRepository.sumSanctionedAmountByStatus(LoanAccountStatus.NPA));
        BigDecimal totalPortfolio = nullSafe(loanAccountRepository.sumTotalPortfolioOutstanding());

        log.debug("NPA - count: {}, outstanding: {}, total portfolio: {}", npaCount, npaOutstanding, totalPortfolio);

        BigDecimal npaRatio = computeRatio(npaOutstanding, totalPortfolio);

        return NpaKpiDto.builder()
                .totalNpaAccounts(npaCount)
                .totalNpaOutstanding(npaOutstanding.setScale(2, RoundingMode.HALF_UP))
                .totalPortfolioOutstanding(totalPortfolio.setScale(2, RoundingMode.HALF_UP))
                .npaRatio(npaRatio)
                .asOfDate(LocalDate.now())
                .build();
    }

    @Override
    public DisbursementKpiDto getDisbursementKpi(LocalDate from, LocalDate to) {
        log.debug("Computing Disbursement KPIs from {} to {}", from, to);

        BigDecimal totalDisbursedAmount = nullSafe(disbursementRepository.sumPostedAmountBetween(from, to));
        long totalDisbursements = disbursementRepository.countByDisbursementDateBetweenAndStatus(
                from, to, DisbursementStatus.POSTED);

        log.debug("Total disbursements: {}, amount: {}", totalDisbursements, totalDisbursedAmount);

        BigDecimal averageDisbursementAmount = BigDecimal.ZERO;
        if (totalDisbursements > 0 && totalDisbursedAmount.compareTo(BigDecimal.ZERO) > 0) {
            averageDisbursementAmount = totalDisbursedAmount
                    .divide(BigDecimal.valueOf(totalDisbursements), 2, RoundingMode.HALF_UP);
        }

        List<Object[]> modeResults = disbursementRepository.sumAmountGroupByMode(from, to);
        Map<String, BigDecimal> disbursementsByMode = new HashMap<>();
        for (Object[] row : modeResults) {
            if (row[0] != null && row[1] != null) {
                String modeName = row[0].toString();
                BigDecimal modeAmount = (BigDecimal) row[1];
                disbursementsByMode.put(modeName, modeAmount.setScale(2, RoundingMode.HALF_UP));
            }
        }

        log.debug("Disbursements by mode: {}", disbursementsByMode);

        return DisbursementKpiDto.builder()
                .totalDisbursements(totalDisbursements)
                .totalDisbursedAmount(totalDisbursedAmount.setScale(2, RoundingMode.HALF_UP))
                .averageDisbursementAmount(averageDisbursementAmount)
                .disbursementsByMode(disbursementsByMode)
                .fromDate(from)
                .toDate(to)
                .build();
    }

    @Override
    public OverdueReportDto getOverdueReport() {
        log.debug("Computing Overdue Report");

        List<Object[]> bucketSummaryRows = delinquencyRecordRepository.getBucketSummary();
        List<BucketSummaryDto> buckets = new ArrayList<>();
        long totalOverdueAccounts = 0L;
        BigDecimal totalOverdueAmount = BigDecimal.ZERO;

        for (Object[] row : bucketSummaryRows) {
            if (row[0] == null) continue;

            DelinquencyBucket bucket = (DelinquencyBucket) row[0];
            Long accountCount = ((Number) row[1]).longValue();
            BigDecimal overdueAmount = row[2] != null ? (BigDecimal) row[2] : BigDecimal.ZERO;

            BucketSummaryDto bucketDto = BucketSummaryDto.builder()
                    .bucket(bucket.name())
                    .accountCount(accountCount)
                    .totalOverdueAmount(overdueAmount.setScale(2, RoundingMode.HALF_UP))
                    .build();
            buckets.add(bucketDto);

            totalOverdueAccounts += accountCount;
            totalOverdueAmount = totalOverdueAmount.add(overdueAmount);
        }

        log.debug("Overdue report - total accounts: {}, total amount: {}", totalOverdueAccounts, totalOverdueAmount);

        return OverdueReportDto.builder()
                .buckets(buckets)
                .totalOverdueAccounts(totalOverdueAccounts)
                .totalOverdueAmount(totalOverdueAmount.setScale(2, RoundingMode.HALF_UP))
                .asOfDate(LocalDate.now())
                .build();
    }

    @Override
    public CollectionEfficiencyDto getCollectionEfficiency(LocalDate from, LocalDate to) {
        log.debug("Computing Collection Efficiency from {} to {}", from, to);

        BigDecimal totalEmiDemand = nullSafe(repaymentScheduleRepository.sumTotalDueBetween(from, to));
        BigDecimal totalCollected = nullSafe(repaymentRepository.sumCollectedBetween(from, to));

        log.debug("EMI demand: {}, collected: {}", totalEmiDemand, totalCollected);

        BigDecimal collectionEfficiency = BigDecimal.ZERO;
        if (totalEmiDemand.compareTo(BigDecimal.ZERO) != 0) {
            collectionEfficiency = totalCollected
                    .multiply(BigDecimal.valueOf(100))
                    .divide(totalEmiDemand, 2, RoundingMode.HALF_UP);
        }

        log.debug("Collection efficiency: {}%", collectionEfficiency);

        return CollectionEfficiencyDto.builder()
                .totalEmiDemand(totalEmiDemand.setScale(2, RoundingMode.HALF_UP))
                .totalCollected(totalCollected.setScale(2, RoundingMode.HALF_UP))
                .collectionEfficiency(collectionEfficiency)
                .fromDate(from)
                .toDate(to)
                .build();
    }

    /**
     * Null-safe wrapper to return BigDecimal.ZERO for null values from JPA queries.
     */
    private BigDecimal nullSafe(BigDecimal value) {
        return value != null ? value : BigDecimal.ZERO;
    }

    /**
     * Compute ratio as a percentage (numerator / denominator * 100), guarding against zero denominator.
     */
    private BigDecimal computeRatio(BigDecimal numerator, BigDecimal denominator) {
        if (denominator == null || denominator.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }
        return numerator
                .multiply(BigDecimal.valueOf(100))
                .divide(denominator, 2, RoundingMode.HALF_UP);
    }
}
