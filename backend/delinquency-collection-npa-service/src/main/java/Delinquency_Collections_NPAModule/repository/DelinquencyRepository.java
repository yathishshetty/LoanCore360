package Delinquency_Collections_NPAModule.repository;

import Delinquency_Collections_NPAModule.entity.DelinquencyRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DelinquencyRepository extends JpaRepository<DelinquencyRecord, Long> {
    Optional<DelinquencyRecord> findByLoanAccountId(Long loanAccountId);
}
