package Delinquency_Collections_NPAModule.repository;

import Delinquency_Collections_NPAModule.entity.CollectionAction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CollectionActionRepository extends JpaRepository<CollectionAction, Long> {
    List<CollectionAction> findByLoanAccountId(Long loanAccountId);
}
