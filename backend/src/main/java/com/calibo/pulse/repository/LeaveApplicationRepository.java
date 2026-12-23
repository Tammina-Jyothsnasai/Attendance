package com.calibo.pulse.repository;

import com.calibo.pulse.entity.LeaveApplication;
import com.calibo.pulse.entity.enums.LeaveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface LeaveApplicationRepository extends JpaRepository<LeaveApplication, String> {
    List<LeaveApplication> findByLearnerLearnerIdOrderBySubmissionDateDescLeaveApplicationIdDesc(String learnerId);
    List<LeaveApplication> findByBatchBatchIdOrderBySubmissionDateDescLeaveApplicationIdDesc(String batchId);
    List<LeaveApplication> findByBatchBatchIdInOrderBySubmissionDateDescLeaveApplicationIdDesc(List<String> batchIds);
    List<LeaveApplication> findByLeaveStatusOrderBySubmissionDateDesc(LeaveStatus status);
    List<LeaveApplication> findByBatchBatchIdInAndLeaveStatus(List<String> batchIds, LeaveStatus status);
    List<LeaveApplication> findAllByOrderBySubmissionDateDescLeaveApplicationIdDesc();
    long countByLeaveStatus(LeaveStatus status);
    long countByBatchBatchIdInAndLeaveStatus(List<String> batchIds, LeaveStatus status);
    long countByLearnerLearnerIdAndLeaveStatus(String learnerId, LeaveStatus status);

    @Query("SELECT l FROM LeaveApplication l WHERE l.learner.learnerId = :learnerId " +
           "AND l.leaveStatus = :status AND l.fromDate <= :toDate AND l.toDate >= :fromDate")
    List<LeaveApplication> findOverlappingLeaves(
        @Param("learnerId") String learnerId,
        @Param("status") LeaveStatus status,
        @Param("fromDate") LocalDate fromDate,
        @Param("toDate") LocalDate toDate);

    @Query("SELECT l FROM LeaveApplication l WHERE l.batch.batchId = :batchId " +
           "AND l.leaveStatus = 'APPROVED' AND l.fromDate <= :date AND l.toDate >= :date")
    List<LeaveApplication> findApprovedLeavesForBatchOnDate(
        @Param("batchId") String batchId,
        @Param("date") LocalDate date);
}
