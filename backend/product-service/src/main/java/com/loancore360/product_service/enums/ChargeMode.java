package com.loancore360.product_service.enums;

/**
 * Maps to MySQL ENUM('Flat','Floating Rate','Percent') in ChargeRule.Mode.
 *
 * "Floating Rate" contains a space and is therefore not a valid Java identifier,
 * so we cannot use @Enumerated(EnumType.STRING) directly.
 * A JPA AttributeConverter (ChargeModeConverter) handles the translation.
 */
public enum ChargeMode {

    Flat("Flat"),
    FloatingRate("Floating Rate"),
    Percent("Percent");

    private final String dbValue;

    ChargeMode(String dbValue) {
        this.dbValue = dbValue;
    }

    public String getDbValue() {
        return dbValue;
    }

    /** Reverse-lookup used by ChargeModeConverter. */
    public static ChargeMode fromDbValue(String value) {
        for (ChargeMode mode : values()) {
            if (mode.dbValue.equals(value)) {
                return mode;
            }
        }
        throw new IllegalArgumentException("Unknown ChargeMode DB value: '" + value + "'");
    }
}
