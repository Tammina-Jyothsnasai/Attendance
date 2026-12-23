package com.calibo.pulse.repository;

import com.calibo.pulse.entity.AttendanceAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttendanceAuditLogRepository extends JpaRepository<AttendanceAuditLog, Long> {
    List<AttendanceAuditLog> findByAttendanceAttendanceIdOrderByModifiedAtDesc(String attendanceId);
    List<AttendanceAuditLog> findByBatchIdOrderByModifiedAtDesc(String batchId);
    List<AttendanceAuditLog> findTop30ByOrderByModifiedAtDesc();
}
