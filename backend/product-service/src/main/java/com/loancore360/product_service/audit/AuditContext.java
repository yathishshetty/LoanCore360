package com.loancore360.product_service.audit;

public class AuditContext {

    private AuditContext() {}
    // WHY private constructor: This is a utility class
    // Nobody should create an instance of it

    private static final ThreadLocal<String> currentUser =
            ThreadLocal.withInitial(() -> "SYSTEM");
    // WHY ThreadLocal:
    // In a web application, multiple requests are handled SIMULTANEOUSLY
    // Each request runs in its own thread
    // ThreadLocal stores one value PER THREAD — so each request
    // has its own "current user" without interfering with others
    //
    // ThreadLocal.withInitial(() -> "SYSTEM") means:
    // If no user is set for this thread, default to "SYSTEM"
    //
    // Later when RBAC is done, the JWT filter will call:
    // AuditContext.setCurrentUser(jwtToken.getUsername())
    // BEFORE the request reaches the controller
    // So every audit log will automatically get the real user

    public static String getCurrentUser() {
        return currentUser.get();
        // Gets the current user for THIS thread (this request)
    }

    public static void setCurrentUser(String username) {
        currentUser.set(username);
        // Sets the user for THIS thread
        // Called by JWT filter when RBAC is implemented
    }

    public static void clear() {
        currentUser.remove();
        // WHY: Must clear ThreadLocal after each request
        // Thread pools REUSE threads — if you don't clear,
        // the next request on the same thread gets the previous user's name
        // This is a common and dangerous bug in enterprise applications
    }
}