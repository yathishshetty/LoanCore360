package com.loanAccountandDisbursement.controller;

import com.loanAccountandDisbursement.dto.DisbursementDTO;
import com.loanAccountandDisbursement.service.DisbursementService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/disbursement")
public class DisbursementController {

    private final DisbursementService service;

    public DisbursementController(DisbursementService service){
        this.service=service;
    }

    @PostMapping("/disburse")
    public DisbursementDTO disburseLoan(@RequestBody DisbursementDTO dto){
        return service.disburseLoan(dto);
    }

    /** Full disbursement history for the Operations team. Newest first. */
    @GetMapping
    public List<DisbursementDTO> getAllDisbursements() {
        return service.getAllDisbursements();
    }

    /** Disbursement history for a single loan account. */
    @GetMapping("/loan/{loanAccountId}")
    public List<DisbursementDTO> getDisbursementsForLoan(@PathVariable Long loanAccountId) {
        return service.getDisbursementsForLoan(loanAccountId);
    }

    @PostMapping("/internal/{loanAccountId}/close")
    public void closeDisbursement(@PathVariable Long loanAccountId) {
        service.closeDisbursementByLoanAccount(loanAccountId);
    }
}
