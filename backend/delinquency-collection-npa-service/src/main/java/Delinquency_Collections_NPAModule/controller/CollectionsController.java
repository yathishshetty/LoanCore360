package Delinquency_Collections_NPAModule.controller;

import Delinquency_Collections_NPAModule.dto.DelinquencyResponseDTO;
import Delinquency_Collections_NPAModule.dto.CollectionActionRequest;
import Delinquency_Collections_NPAModule.entity.CollectionAction;
import Delinquency_Collections_NPAModule.service.CollectionsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/collections")
public class CollectionsController {

    @Autowired
    private CollectionsService collectionsService;

    // ── Chain 6: Sync DPD from real schedule — no manual dpd param ───────────
    @PostMapping("/sync-status/{loanId}")
    public ResponseEntity<DelinquencyResponseDTO> syncStatus(
            @PathVariable Long loanId) {
        DelinquencyResponseDTO response =
                collectionsService.syncBucketFromSchedule(loanId);
        return ResponseEntity.ok(response);
    }

    // Log Collection Action - FIXED: Now uses CollectionActionRequest DTO
    @PostMapping("/actions")
    public ResponseEntity<String> logAction(@RequestBody CollectionActionRequest request) {
        String result = collectionsService.saveAction(request);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/history/{loanId}")
    public ResponseEntity<List<CollectionAction>> getHistory(@PathVariable Long loanId) {
        List<CollectionAction> history = collectionsService.getHistory(loanId);
        return ResponseEntity.ok(history);
    }

    // Mark a loan account as CLOSED — settles delinquency record and notifies loan-account service
    @PostMapping("/close/{loanId}")
    public ResponseEntity<DelinquencyResponseDTO> closeLoan(@PathVariable Long loanId) {
        DelinquencyResponseDTO response = collectionsService.markLoanAsClosed(loanId);
        return ResponseEntity.ok(response);
    }
}