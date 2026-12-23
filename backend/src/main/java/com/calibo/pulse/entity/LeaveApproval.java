package com.calibo.pulse.entity;

import com.calibo.pulse.entity.enums.LeaveStatus;
import com.calibo.pulse.entity.enums.Role;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "leave_approvals", indexes = {
    @Index(name = "idx_la_application", columnList = "leave_application_id")
})
public class LeaveApproval {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "approval_id")
    private Long approvalId;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "leave_application_id", nullable = false)
    private LeaveApplication leaveApplication;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "reviewer_user_id")
    private User reviewerUser;

    @Enumerated(EnumType.STRING)
    @Column(name = "reviewer_role", length = 20, nullable = false)
    private Role reviewerRole;

    @Enumerated(EnumType.STRING)
    @Column(name = "decision", length = 20, nullable = false)
    private LeaveStatus decision;

    @Column(name = "remarks", columnDefinition = "TEXT")
    private String remarks;

    @Column(name = "decided_at", nullable = false)
    private LocalDateTime decidedAt;

    @PrePersist
    protected void onCreate() {
        if (this.decidedAt == null) this.decidedAt = LocalDateTime.now();
    }

    public Long getApprovalId() { return approvalId; }
    public void setApprovalId(Long approvalId) { this.approvalId = approvalId; }
    public LeaveApplication getLeaveApplication() { return leaveApplication; }
    public void setLeaveApplication(LeaveApplication leaveApplication) { this.leaveApplication = leaveApplication; }
    public User getReviewerUser() { return reviewerUser; }
    public void setReviewerUser(User reviewerUser) { this.reviewerUser = reviewerUser; }
    public Role getReviewerRole() { return reviewerRole; }
    public void setReviewerRole(Role reviewerRole) { this.reviewerRole = reviewerRole; }
    public LeaveStatus getDecision() { return decision; }
    public void setDecision(LeaveStatus decision) { this.decision = decision; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public LocalDateTime getDecidedAt() { return decidedAt; }
    public void setDecidedAt(LocalDateTime decidedAt) { this.decidedAt = decidedAt; }
}
