package com.loanAccountandDisbursement.controller;

import com.loanAccountandDisbursement.dto.DisbursementDTO;
import com.loanAccountandDisbursement.dto.LoanAccountDTO;
import com.loanAccountandDisbursement.dto.StatusUpdateRequest;
import com.loanAccountandDisbursement.entity.LoanAccount;
import com.loanAccountandDisbursement.service.LoanAccountService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/loanaccount")
public class LoanAccountController {

    private final LoanAccountService service;

    public LoanAccountController(
            LoanAccountService service) {

        this.service = service;
    }

    @PostMapping("/create")
    public LoanAccount createLoan(@RequestBody LoanAccountDTO dto) {

        return service.createLoanAccount(dto);
    }

    @GetMapping("/{id}")
    public LoanAccount getLoan(@PathVariable Long id) {

        return service.getLoanAccount(id);
    }

    // ── Chain 5 & 7 — auto-close and NPA flip ────────────────────────────────
    @PostMapping("/{id}/status")
    public LoanAccount updateStatus(@PathVariable Long id,
                                    @RequestBody StatusUpdateRequest request) {
        return service.updateStatus(id, request.getStatus());
    }
    // ── Chain 7 — internal NPA flip from delinquency-service ─────────────────
    @PostMapping("/internal/{id}/status")
    public LoanAccount updateStatusInternal(@PathVariable Long id,
                                            @RequestBody StatusUpdateRequest request) {
        return service.updateStatus(id, request.getStatus());
    }

    @GetMapping("/internal/{id}")
    public LoanAccount getLoanAccountInternal(@PathVariable Long id) {
        return service.getLoanAccount(id);
    }
}
