package com.calibo.pulse.entity.enums;

public enum LeaveStatus {
    PENDING("Pending"),
    APPROVED("Approved"),
    REJECTED("Rejected"),
    CANCELLED("Cancelled");

    private final String label;

    LeaveStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public static LeaveStatus fromLabel(String value) {
        if (value == null) throw new IllegalArgumentException("Leave status cannot be null");
        String norm = value.trim().toLowerCase();
        return switch (norm) {
            case "pending" -> PENDING;
            case "approved" -> APPROVED;
            case "rejected" -> REJECTED;
            case "cancelled", "canceled" -> CANCELLED;
            default -> throw new IllegalArgumentException("Invalid leave status: " + value);
        };
    }
}
