package com.loancore360.analytics.repository;

import com.loancore360.analytics.entity.DelinquencyRecord;
import com.loancore360.analytics.enums.DelinquencyBucket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DelinquencyRecordRepository extends JpaRepository<DelinquencyRecord, Long> {

    long countByBucket(DelinquencyBucket bucket);

    List<DelinquencyRecord> findByBucket(DelinquencyBucket bucket);

    @Query("SELECT dr.bucket, COUNT(dr), SUM(rs.totalDue) FROM DelinquencyRecord dr JOIN RepaymentSchedule rs ON dr.loanAccountId = rs.loanAccountId WHERE rs.status = com.loancore360.analytics.enums.RepaymentStatus.OVERDUE GROUP BY dr.bucket")
    List<Object[]> getBucketSummary();
}
