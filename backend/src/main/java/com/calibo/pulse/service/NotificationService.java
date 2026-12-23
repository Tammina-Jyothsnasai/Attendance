package com.calibo.pulse.service;

import com.calibo.pulse.entity.LeaveApplication;
import com.calibo.pulse.entity.Notification;
import com.calibo.pulse.entity.User;
import com.calibo.pulse.entity.enums.ReadStatus;
import com.calibo.pulse.entity.enums.Role;
import com.calibo.pulse.exception.ApiException;
import com.calibo.pulse.repository.NotificationRepository;
import com.calibo.pulse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final IdGeneratorService idGenerator;

    public NotificationService(NotificationRepository notificationRepository,
                               UserRepository userRepository,
                               IdGeneratorService idGenerator) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.idGenerator = idGenerator;
    }

    @Transactional
    public Notification create(User recipient,
                               String type,
                               String message,
                               LeaveApplication leave,
                               String batchId,
                               String dedupKey) {
        if (dedupKey != null && notificationRepository.existsByDedupKey(dedupKey)) {
            return null;
        }
        Notification n = new Notification();
        n.setNotificationId(idGenerator.nextId("Notification", "notificationId", "NOT", 3));
        n.setRecipient(recipient);
        n.setRecipientRole(recipient.getRole());
        n.setNotificationType(type);
        n.setMessage(message);
        n.setReadStatus(ReadStatus.UNREAD);
        n.setRelatedLeaveApplication(leave);
        n.setRelatedBatchId(batchId);
        n.setDedupKey(dedupKey);
        return notificationRepository.save(n);
    }

    public void notifyAdmins(String type, String message, LeaveApplication leave, String batchId, String dedupPrefix) {
        List<User> admins = userRepository.findByRole(Role.ADMIN);
        for (User admin : admins) {
            String key = dedupPrefix == null ? null : dedupPrefix + "_" + admin.getUserId();
            create(admin, type, message, leave, batchId, key);
        }
    }

    public List<Map<String, Object>> getForUser(String userId) {
        return notificationRepository.findByRecipientUserIdOrderByCreatedAtDesc(userId).stream()
            .map(this::toDto)
            .toList();
    }

    public long getUnreadCount(String userId) {
        return notificationRepository.countByRecipientUserIdAndReadStatus(userId, ReadStatus.UNREAD);
    }

    @Transactional
    public Map<String, Object> markRead(String notificationId, String userId) {
        Notification n = notificationRepository.findById(notificationId)
            .orElseThrow(() -> ApiException.notFound("Notification not found."));
        if (!n.getRecipient().getUserId().equals(userId)) {
            throw ApiException.forbidden("You cannot modify another user's notification.");
        }
        n.setReadStatus(ReadStatus.READ);
        n.setReadAt(LocalDateTime.now());
        notificationRepository.save(n);
        return toDto(n);
    }

    @Transactional
    public int markAllRead(String userId) {
        List<Notification> list = notificationRepository.findByRecipientUserIdOrderByCreatedAtDesc(userId);
        int count = 0;
        for (Notification n : list) {
            if (n.getReadStatus() == ReadStatus.UNREAD) {
                n.setReadStatus(ReadStatus.READ);
                n.setReadAt(LocalDateTime.now());
                count++;
            }
        }
        notificationRepository.saveAll(list);
        return count;
    }

    public Map<String, Object> toDto(Notification n) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("notificationId", n.getNotificationId());
        m.put("recipientId", n.getRecipient().getUserId());
        m.put("recipientName", n.getRecipient().getFullName());
        m.put("recipientRole", n.getRecipientRole().name());
        m.put("notificationType", n.getNotificationType());
        m.put("message", n.getMessage());
        m.put("readStatus", n.getReadStatus().name());
        m.put("read", n.getReadStatus() == ReadStatus.READ);
        m.put("relatedLeaveApplicationId", n.getRelatedLeaveApplication() != null ? n.getRelatedLeaveApplication().getLeaveApplicationId() : null);
        m.put("relatedBatchId", n.getRelatedBatchId());
        m.put("createdAt", n.getCreatedAt() != null ? n.getCreatedAt().toString() : null);
        m.put("readAt", n.getReadAt() != null ? n.getReadAt().toString() : null);
        return m;
    }
}
