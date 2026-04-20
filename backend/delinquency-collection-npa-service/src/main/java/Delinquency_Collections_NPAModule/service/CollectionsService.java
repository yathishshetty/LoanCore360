package Delinquency_Collections_NPAModule.service;

import Delinquency_Collections_NPAModule.entity.CollectionAction;
import Delinquency_Collections_NPAModule.entity.DelinquencyRecord;
import Delinquency_Collections_NPAModule.repository.CollectionActionRepository;
import Delinquency_Collections_NPAModule.repository.DelinquencyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class CollectionsService {

    @Autowired
    private DelinquencyRepository delinquencyRepository;

    @Autowired
    private CollectionActionRepository actionRepository;

    public DelinquencyRecord updateBucketMovement(Long loanId, Integer dpd) {
        DelinquencyRecord record = delinquencyRepository.findByLoanAccountId(loanId)
                .orElse(new DelinquencyRecord(null, loanId, dpd, "", "Active"));

        record.setDaysPastDue(dpd);

        // Logical Template for Bucket Categorization
        if (dpd <= 30) record.setBucket("0-30");
        else if (dpd <= 60) record.setBucket("31-60");
        else if (dpd <= 90) record.setBucket("61-90");
        else {
            record.setBucket("90+");
            record.setStatus("NPA"); // Management logic: Mark as Non-Performing Asset
        }

        return delinquencyRepository.save(record);
    }

    public CollectionAction logAction(CollectionAction action) {
        action.setActionDate(LocalDateTime.now());
        return actionRepository.save(action);
    }

    public List<CollectionAction> getHistory(Long loanId) {
        return actionRepository.findByLoanAccountId(loanId);
    }
}
