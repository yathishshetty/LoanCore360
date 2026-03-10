package com.loan.identity_service.Controller;

import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/users")
public class UserController {

    @GetMapping("/admin/dashboard")
    public String adminAccess(){
        return "Admin Access Granted";
    }

    @GetMapping("/manager/dashboard")
    public String managerAccess(){
        return "Manager Access Granted";
    }

}
