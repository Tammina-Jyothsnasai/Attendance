package com.calibo.pulse.entity.enums;

public enum AttendanceStatus {
    PRESENT("Present"),
    ABSENT("Absent"),
    LATE("Late"),
    ON_LEAVE("On Leave"),
    PENDING("Pending");

    private final String label;

    AttendanceStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public static AttendanceStatus fromLabel(String value) {
        if (value == null) throw new IllegalArgumentException("Attendance status cannot be null");
        String norm = value.trim().toLowerCase();
        return switch (norm) {
            case "present" -> PRESENT;
            case "absent" -> ABSENT;
            case "late" -> LATE;
            case "on leave", "on_leave", "leave" -> ON_LEAVE;
            case "pending" -> PENDING;
            default -> throw new IllegalArgumentException("Invalid attendance status: " + value);
        };
    }
}
