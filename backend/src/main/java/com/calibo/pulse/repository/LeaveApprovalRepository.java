package com.calibo.pulse.repository;

import com.calibo.pulse.entity.LeaveApproval;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LeaveApprovalRepository extends JpaRepository<LeaveApproval, Long> {
    List<LeaveApproval> findByLeaveApplicationLeaveApplicationIdOrderByDecidedAtDesc(String leaveApplicationId);
    List<LeaveApproval> findTop20ByOrderByDecidedAtDesc();
}
