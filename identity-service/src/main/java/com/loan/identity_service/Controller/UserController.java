package com.loan.identity_service.Controller;

import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/users")
public class UserController {

    @GetMapping("/admin/dashboard")
    public String adminAccess(){
        return "Admin Access Granted";
    }

    @GetMapping("/branchofficer/dashboard")
    public String managerAccess(){
        return "Branch Officer Access Granted";
    }

    @GetMapping("/approver/dashboard")
    public String approverAccess(){
        return "Approver Access Granted";
    }
    @GetMapping("/operations/dashboard")
    public String operationsAccess(){
        return "Operations Officer Access Granted";
    }
    @GetMapping("/collections/dashboard")
    public String collectionsAccess(){
        return "Collections Officer Access Granted";
    }
    @GetMapping("/customer/dashboard")
    public String customerAccess(){
        return "Customer Access Granted";
    }

}
