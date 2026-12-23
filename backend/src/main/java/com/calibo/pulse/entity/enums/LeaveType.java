package com.calibo.pulse.entity.enums;

public enum LeaveType {
    FULL_DAY("Full Day"),
    HALF_DAY("Half Day");

    private final String label;

    LeaveType(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public static LeaveType fromLabel(String value) {
        if (value == null) throw new IllegalArgumentException("Leave type cannot be null");
        String norm = value.trim().toLowerCase();
        return switch (norm) {
            case "full day", "full_day" -> FULL_DAY;
            case "half day", "half_day" -> HALF_DAY;
            default -> throw new IllegalArgumentException("Invalid leave type: " + value);
        };
    }
}
