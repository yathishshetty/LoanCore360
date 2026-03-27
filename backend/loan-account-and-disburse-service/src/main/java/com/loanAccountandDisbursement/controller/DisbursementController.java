package com.loanAccountandDisbursement.controller;

import com.loanAccountandDisbursement.dto.DisbursementDTO;
import com.loanAccountandDisbursement.service.DisbursementService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
}
