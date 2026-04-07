package com.loan.identity_service.Service;

import com.loan.identity_service.entity.AuditLog;
import com.loan.identity_service.repository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AuditLogService {

    @Autowired
    private AuditLogRepository auditLogRepository;

    public void logAction(Long userId, String action, HttpServletRequest request){
        AuditLog log=new AuditLog();
        log.setUserId(userId);
        log.setAction(action);
        log.setTimestamp(LocalDateTime.now());
        log.setMetadata("IP: " + request.getRemoteAddr() + " User-Agent: " + request.getHeader("User-Agent"));
        auditLogRepository.save(log);
    }
}
