package com.loan.identity_service.audit;

import com.loan.identity_service.Service.AuditLogService;
import jakarta.servlet.http.HttpServletRequest;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.AfterReturning;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Aspect
@Component
public class AuditAspect {

    private final AuditLogService auditLogService;

    public AuditAspect(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @AfterReturning(pointcut = "execution(* com.loan.identity_service.Controller.*.*(..))")
    public void auditControllerAction(JoinPoint joinPoint) {

        ServletRequestAttributes attrs =
                (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();

        if (attrs == null) return;

        HttpServletRequest request = attrs.getRequest();
        Long userId = (Long) request.getAttribute("userId");

        if (userId == null) return;

        String resource = request.getRequestURI();

        // Skip self-logging and endpoints that perform their own manual audit
        if (resource.equals("/audit/log")) return;
        if (resource.equals("/auth/logout")) return;
        if (resource.equals("/auth/login")) return;

        String action = joinPoint.getSignature().getName().toUpperCase();

        auditLogService.logAction(userId, action, resource, request);
    }
}