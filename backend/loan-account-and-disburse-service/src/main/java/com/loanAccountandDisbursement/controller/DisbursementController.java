package com.loanAccountandDisbursement.controller;

import com.loanAccountandDisbursement.dto.DisbursementDTO;
import com.loanAccountandDisbursement.service.DisbursementService;
import org.springframework.web.bind.annotation.*;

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
    @PostMapping("/internal/{loanAccountId}/close")
    public void closeDisbursement(@PathVariable Long loanAccountId) {
        service.closeDisbursementByLoanAccount(loanAccountId);
    }
}
