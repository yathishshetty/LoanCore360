package com.loan.identity_service.Service;

import com.loan.identity_service.entity.AuditLog;
import com.loan.identity_service.repository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.time.temporal.ChronoUnit;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class AuditLogService {

    @Autowired
    private AuditLogRepository auditLogRepository;

    public void logAction(Long userId, String action, String resource, HttpServletRequest request){
        AuditLog log=new AuditLog();
        String role = request.getAttribute("role") != null
                ? (String) request.getAttribute("role")
                : "UNKNOWN";
        log.setUserId(userId);
        log.setAction(action);
        log.setResource(resource);
        log.setTimestamp(LocalDateTime.now().truncatedTo(ChronoUnit.MILLIS));
        log.setMetadata("IP: " + request.getRemoteAddr() + " | Role: " + role + " | Agent: " + request.getHeader("User-Agent"));
        auditLogRepository.save(log);
    }
    public void logLogin(Long userId, String role, HttpServletRequest request) {
        String ip = request.getRemoteAddr();
        String agent = request.getHeader("User-Agent");

        AuditLog log = new AuditLog();
        log.setUserId(userId);
        log.setAction("LOGIN");
        log.setResource("/auth/login");
        log.setTimestamp(LocalDateTime.now().truncatedTo(ChronoUnit.MILLIS));
        log.setMetadata("IP: " + ip + " | Role: " + role + " | Agent: " + agent);

        auditLogRepository.save(log);
    }

    public void logLogout(Long userId, String role, HttpServletRequest request) {
        String ip = request.getRemoteAddr();
        String agent = request.getHeader("User-Agent");

        AuditLog log = new AuditLog();
        log.setUserId(userId);
        log.setAction("LOGOUT");
        log.setResource("/auth/logout");
        log.setTimestamp(LocalDateTime.now().truncatedTo(ChronoUnit.MILLIS));
        log.setMetadata("IP: " + ip + " | Role: " + role + " | Agent: " + agent);

        auditLogRepository.save(log);
    }
    public List<AuditLog> getByUserId(Long userId) {
        return auditLogRepository.findByUserId(userId);
    }

    public List<AuditLog> getByAction(String action) {
        return auditLogRepository.findByAction(action);
    }
}
