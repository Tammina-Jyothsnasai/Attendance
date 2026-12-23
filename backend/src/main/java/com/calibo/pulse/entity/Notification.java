package com.calibo.pulse.entity;

import com.calibo.pulse.entity.enums.ReadStatus;
import com.calibo.pulse.entity.enums.Role;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "notifications", indexes = {
    @Index(name = "idx_notif_recipient_read", columnList = "recipient_id, read_status"),
    @Index(name = "idx_notif_created", columnList = "created_at")
})
public class Notification {

    @Id
    @Column(name = "notification_id", length = 20, nullable = false)
    private String notificationId;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "recipient_id", nullable = false)
    private User recipient;

    @Enumerated(EnumType.STRING)
    @Column(name = "recipient_role", length = 20, nullable = false)
    private Role recipientRole;

    @Column(name = "notification_type", length = 80, nullable = false)
    private String notificationType;

    @Column(name = "message", columnDefinition = "TEXT", nullable = false)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(name = "read_status", length = 20, nullable = false)
    private ReadStatus readStatus = ReadStatus.UNREAD;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_leave_application_id")
    private LeaveApplication relatedLeaveApplication;

    @Column(name = "related_batch_id", length = 20)
    private String relatedBatchId;

    @Column(name = "dedup_key", length = 120, unique = true)
    private String dedupKey;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "read_at")
    private LocalDateTime readAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) this.createdAt = LocalDateTime.now();
    }

    public String getNotificationId() { return notificationId; }
    public void setNotificationId(String notificationId) { this.notificationId = notificationId; }
    public User getRecipient() { return recipient; }
    public void setRecipient(User recipient) { this.recipient = recipient; }
    public Role getRecipientRole() { return recipientRole; }
    public void setRecipientRole(Role recipientRole) { this.recipientRole = recipientRole; }
    public String getNotificationType() { return notificationType; }
    public void setNotificationType(String notificationType) { this.notificationType = notificationType; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public ReadStatus getReadStatus() { return readStatus; }
    public void setReadStatus(ReadStatus readStatus) { this.readStatus = readStatus; }
    public LeaveApplication getRelatedLeaveApplication() { return relatedLeaveApplication; }
    public void setRelatedLeaveApplication(LeaveApplication relatedLeaveApplication) { this.relatedLeaveApplication = relatedLeaveApplication; }
    public String getRelatedBatchId() { return relatedBatchId; }
    public void setRelatedBatchId(String relatedBatchId) { this.relatedBatchId = relatedBatchId; }
    public String getDedupKey() { return dedupKey; }
    public void setDedupKey(String dedupKey) { this.dedupKey = dedupKey; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getReadAt() { return readAt; }
    public void setReadAt(LocalDateTime readAt) { this.readAt = readAt; }
}
