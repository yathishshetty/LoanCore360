package com.loancore360.product_service.enums;

public enum ProductStatus {
    /** The product is being configured by the Admin and is not yet visible to Branch Officers. */
    DRAFT,

    /** The product is live and customers can apply for it. */
    ACTIVE,

    /** Temporarily disabled (e.g., during a policy review). */
    INACTIVE,

    /** The product is no longer offered, but remains in the DB for historical reporting. */
    RETIRED
}