package Delinquency_Collections_NPAModule.controller;

import Delinquency_Collections_NPAModule.entity.CollectionAction;
import Delinquency_Collections_NPAModule.entity.DelinquencyRecord;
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

    // Trigger bucket movement (usually called by a batch scheduler)
    @PostMapping("/sync-status/{loanId}")
    public ResponseEntity<DelinquencyRecord> syncStatus(@PathVariable Long loanId, @RequestParam Integer dpd) {
        return ResponseEntity.ok(collectionsService.updateBucketMovement(loanId, dpd));
    }

    // Log a new recovery workflow action (JSON Input)
    @PostMapping("/actions")
    public ResponseEntity<CollectionAction> logAction(@RequestBody CollectionAction action) {
        return ResponseEntity.ok(collectionsService.logAction(action));
    }

    // Get all collection attempts for an account
    @GetMapping("/history/{loanId}")
    public ResponseEntity<List<CollectionAction>> getHistory(@PathVariable Long loanId) {
        return ResponseEntity.ok(collectionsService.getHistory(loanId));
    }
}
