package Delinquency_Collections_NPAModule.service;

import Delinquency_Collections_NPAModule.dto.DelinquencyResponseDTO;
import Delinquency_Collections_NPAModule.dto.CollectionActionRequest;
import Delinquency_Collections_NPAModule.entity.CollectionAction;
import Delinquency_Collections_NPAModule.entity.DelinquencyRecord;
import Delinquency_Collections_NPAModule.enums.Status;
import Delinquency_Collections_NPAModule.exception.ResourceNotFoundException;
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
    private CollectionActionRepository collectionActionRepository;

    public DelinquencyResponseDTO updateBucketMovement(Long loanId, Integer dpd) {
        DelinquencyRecord entity = delinquencyRepository.findByLoanAccountId(loanId)
                .orElse(new DelinquencyRecord());

        entity.setLoanAccountId(loanId);
        entity.setDaysPastDue(dpd);

        // Standard Banking Bucket Logic
        if (dpd <= 30) {
            entity.setBucket("0-30");
            entity.setStatus(Status.ACTIVE);
        } else if (dpd <= 60) {
            entity.setBucket("31-60");
            entity.setStatus(Status.ACTIVE);
        } else if (dpd <= 90) {
            entity.setBucket("61-90");
            entity.setStatus(Status.ACTIVE);
        } else {
            entity.setBucket("90+");
            entity.setStatus(Status.NPA);
        }

        DelinquencyRecord savedEntity = delinquencyRepository.save(entity);

        return DelinquencyResponseDTO.builder()
                .loanId(savedEntity.getLoanAccountId())
                .dpd(savedEntity.getDaysPastDue())
                .currentBucket(savedEntity.getBucket())
                .accountStatus(savedEntity.getStatus())
                .message("Bucket status updated successfully")
                .build();
    }

    public String saveAction(CollectionActionRequest request) {
        CollectionAction action = new CollectionAction();

        // Mapping DTO to Entity
        action.setLoanAccountId(request.getLoanAccountId());
        action.setActionType(request.getActionType());
        action.setNotes(request.getNotes());

        // Auto-set the timestamp for audit purposes
        action.setActionDate(LocalDateTime.now());

        collectionActionRepository.save(action);

        return "Collection Action '" + request.getActionType() + "' logged for Loan ID: " + request.getLoanAccountId();
    }

    public List<CollectionAction> getHistory(Long loanId) {
        List<CollectionAction> history = collectionActionRepository.findByLoanAccountId(loanId);

        // If the list is empty, it means no actions were found for this ID
        if (history.isEmpty()) {
            throw new ResourceNotFoundException("No collection history found for Loan ID: " + loanId);
        }

        return history;
    }
}