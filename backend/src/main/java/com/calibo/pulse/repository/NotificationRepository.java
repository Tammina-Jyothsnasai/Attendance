package com.calibo.pulse.repository;

import com.calibo.pulse.entity.Notification;
import com.calibo.pulse.entity.enums.ReadStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, String> {
    List<Notification> findByRecipientUserIdOrderByCreatedAtDesc(String recipientId);
    long countByRecipientUserIdAndReadStatus(String recipientId, ReadStatus status);
    boolean existsByDedupKey(String dedupKey);
    List<Notification> findTop20ByOrderByCreatedAtDesc();
}
