package com.calibo.pulse.entity;

import com.calibo.pulse.entity.enums.AttendanceStatus;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "attendance",
    uniqueConstraints = @UniqueConstraint(name = "uk_attendance_unique", columnNames = {"learner_id", "batch_id", "attendance_date"}),
    indexes = {
        @Index(name = "idx_att_batch_date", columnList = "batch_id, attendance_date"),
        @Index(name = "idx_att_learner_date", columnList = "learner_id, attendance_date"),
        @Index(name = "idx_att_date", columnList = "attendance_date"),
        @Index(name = "idx_att_status", columnList = "status")
    }
)
public class Attendance {

    @Id
    @Column(name = "attendance_id", length = 20, nullable = false)
    private String attendanceId;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "learner_id", nullable = false)
    private Learner learner;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    private Batch batch;

    @Column(name = "attendance_date", nullable = false)
    private LocalDate attendanceDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 20, nullable = false)
    private AttendanceStatus status;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "marked_by_trainer_id")
    private Trainer markedByTrainer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "marked_by_user_id")
    private User markedByUser;

    @Column(name = "remarks", length = 500)
    private String remarks;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "leave_application_id")
    private LeaveApplication leaveApplication;

    @Column(name = "is_demo_data", nullable = false)
    private boolean demoData = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.createdAt == null) this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public String getAttendanceId() { return attendanceId; }
    public void setAttendanceId(String attendanceId) { this.attendanceId = attendanceId; }
    public Learner getLearner() { return learner; }
    public void setLearner(Learner learner) { this.learner = learner; }
    public Batch getBatch() { return batch; }
    public void setBatch(Batch batch) { this.batch = batch; }
    public LocalDate getAttendanceDate() { return attendanceDate; }
    public void setAttendanceDate(LocalDate attendanceDate) { this.attendanceDate = attendanceDate; }
    public AttendanceStatus getStatus() { return status; }
    public void setStatus(AttendanceStatus status) { this.status = status; }
    public Trainer getMarkedByTrainer() { return markedByTrainer; }
    public void setMarkedByTrainer(Trainer markedByTrainer) { this.markedByTrainer = markedByTrainer; }
    public User getMarkedByUser() { return markedByUser; }
    public void setMarkedByUser(User markedByUser) { this.markedByUser = markedByUser; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public LeaveApplication getLeaveApplication() { return leaveApplication; }
    public void setLeaveApplication(LeaveApplication leaveApplication) { this.leaveApplication = leaveApplication; }
    public boolean isDemoData() { return demoData; }
    public void setDemoData(boolean demoData) { this.demoData = demoData; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
