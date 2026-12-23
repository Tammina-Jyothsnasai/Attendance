package com.calibo.pulse.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "holidays",
    uniqueConstraints = @UniqueConstraint(name = "uk_holiday_date_scope", columnNames = {"holiday_date", "applicable_to"}),
    indexes = @Index(name = "idx_holidays_date", columnList = "holiday_date")
)
public class Holiday {

    @Id
    @Column(name = "holiday_id", length = 20, nullable = false)
    private String holidayId;

    @Column(name = "holiday_date", nullable = false)
    private LocalDate holidayDate;

    @Column(name = "holiday_name", length = 150, nullable = false)
    private String holidayName;

    @Column(name = "applicable_to", length = 100, nullable = false)
    private String applicableTo = "All Batches";

    @Column(name = "description", length = 255)
    private String description;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) this.createdAt = LocalDateTime.now();
    }

    public String getHolidayId() { return holidayId; }
    public void setHolidayId(String holidayId) { this.holidayId = holidayId; }
    public LocalDate getHolidayDate() { return holidayDate; }
    public void setHolidayDate(LocalDate holidayDate) { this.holidayDate = holidayDate; }
    public String getHolidayName() { return holidayName; }
    public void setHolidayName(String holidayName) { this.holidayName = holidayName; }
    public String getApplicableTo() { return applicableTo; }
    public void setApplicableTo(String applicableTo) { this.applicableTo = applicableTo; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
