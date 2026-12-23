package com.calibo.pulse.entity;

import com.calibo.pulse.entity.enums.AttendanceStatus;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "attendance_audit_logs", indexes = {
    @Index(name = "idx_audit_att", columnList = "attendance_id"),
    @Index(name = "idx_audit_batch_date", columnList = "batch_id, attendance_date")
})
public class AttendanceAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "audit_id")
    private Long auditId;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "attendance_id", nullable = false)
    private Attendance attendance;

    @Column(name = "learner_id", length = 20, nullable = false)
    private String learnerId;

    @Column(name = "batch_id", length = 20, nullable = false)
    private String batchId;

    @Column(name = "attendance_date", nullable = false)
    private LocalDate attendanceDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "previous_status", length = 20)
    private AttendanceStatus previousStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "new_status", length = 20, nullable = false)
    private AttendanceStatus newStatus;

    @Column(name = "previous_remarks", length = 500)
    private String previousRemarks;

    @Column(name = "new_remarks", length = 500)
    private String newRemarks;

    @Column(name = "change_reason", length = 500, nullable = false)
    private String changeReason;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "modified_by_user_id")
    private User modifiedByUser;

    @Column(name = "modified_by_role", length = 20, nullable = false)
    private String modifiedByRole;

    @Column(name = "modified_at", nullable = false)
    private LocalDateTime modifiedAt;

    @PrePersist
    protected void onCreate() {
        if (this.modifiedAt == null) this.modifiedAt = LocalDateTime.now();
    }

    public Long getAuditId() { return auditId; }
    public void setAuditId(Long auditId) { this.auditId = auditId; }
    public Attendance getAttendance() { return attendance; }
    public void setAttendance(Attendance attendance) { this.attendance = attendance; }
    public String getLearnerId() { return learnerId; }
    public void setLearnerId(String learnerId) { this.learnerId = learnerId; }
    public String getBatchId() { return batchId; }
    public void setBatchId(String batchId) { this.batchId = batchId; }
    public LocalDate getAttendanceDate() { return attendanceDate; }
    public void setAttendanceDate(LocalDate attendanceDate) { this.attendanceDate = attendanceDate; }
    public AttendanceStatus getPreviousStatus() { return previousStatus; }
    public void setPreviousStatus(AttendanceStatus previousStatus) { this.previousStatus = previousStatus; }
    public AttendanceStatus getNewStatus() { return newStatus; }
    public void setNewStatus(AttendanceStatus newStatus) { this.newStatus = newStatus; }
    public String getPreviousRemarks() { return previousRemarks; }
    public void setPreviousRemarks(String previousRemarks) { this.previousRemarks = previousRemarks; }
    public String getNewRemarks() { return newRemarks; }
    public void setNewRemarks(String newRemarks) { this.newRemarks = newRemarks; }
    public String getChangeReason() { return changeReason; }
    public void setChangeReason(String changeReason) { this.changeReason = changeReason; }
    public User getModifiedByUser() { return modifiedByUser; }
    public void setModifiedByUser(User modifiedByUser) { this.modifiedByUser = modifiedByUser; }
    public String getModifiedByRole() { return modifiedByRole; }
    public void setModifiedByRole(String modifiedByRole) { this.modifiedByRole = modifiedByRole; }
    public LocalDateTime getModifiedAt() { return modifiedAt; }
    public void setModifiedAt(LocalDateTime modifiedAt) { this.modifiedAt = modifiedAt; }
}
