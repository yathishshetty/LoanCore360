package Delinquency_Collections_NPAModule.controller;

import Delinquency_Collections_NPAModule.dto.CollectionActionRequest;
import Delinquency_Collections_NPAModule.dto.DelinquencyResponseDTO;
import Delinquency_Collections_NPAModule.dto.NotifyCustomerRequest;
import Delinquency_Collections_NPAModule.entity.CollectionAction;
import Delinquency_Collections_NPAModule.service.CollectionsService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/collections")
public class CollectionsController {

    @Autowired
    private CollectionsService collectionsService;

    @PostMapping("/sync-status/{loanId}")
    public ResponseEntity<DelinquencyResponseDTO> syncStatus(
            @PathVariable Long loanId) {
        return ResponseEntity.ok(
                collectionsService.syncBucketFromSchedule(loanId));
    }

    @PostMapping("/actions")
    public ResponseEntity<String> logAction(
            @RequestBody CollectionActionRequest request) {
        return ResponseEntity.ok(collectionsService.saveAction(request));
    }

    @GetMapping("/history/{loanId}")
    public ResponseEntity<List<CollectionAction>> getHistory(
            @PathVariable Long loanId) {
        return ResponseEntity.ok(collectionsService.getHistory(loanId));
    }

    // ── Resolve delinquency - COLLECTIONS + ADMIN ─────────────────────────
    @PatchMapping("/resolve/{loanId}")
    public ResponseEntity<DelinquencyResponseDTO> resolveDelinquency(
            @PathVariable Long loanId) {
        return ResponseEntity.ok(
                collectionsService.resolveDelinquency(loanId));
    }

    // ── List all non-resolved delinquency records (Collections dashboard) ──
    @GetMapping("/overdue")
    public ResponseEntity<List<DelinquencyResponseDTO>> getAllOverdue() {
        return ResponseEntity.ok(collectionsService.getAllOverdue());
    }

    // ── Send a free-form message from the Collections officer to the
    //    overdue customer. The customer sees it on their Notifications page;
    //    a parallel CollectionAction (type EMAIL) is recorded for audit.
    @PostMapping("/notify/{loanId}")
    public ResponseEntity<DelinquencyResponseDTO> notifyCustomer(
            @PathVariable Long loanId,
            @Valid @RequestBody NotifyCustomerRequest request) {
        return ResponseEntity.ok(
                collectionsService.notifyCustomer(loanId, request));
    }
}