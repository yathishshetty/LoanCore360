package com.loancore360.loan_app_mngmt.exception;


public class BusinessException extends RuntimeException {
    public BusinessException(String message)
    {
        super(message);
    }
}