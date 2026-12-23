package com.calibo.pulse.repository;

import com.calibo.pulse.entity.TrainerLeave;
import com.calibo.pulse.entity.enums.LeaveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface TrainerLeaveRepository extends JpaRepository<TrainerLeave, String> {
    List<TrainerLeave> findByTrainerTrainerIdOrderBySubmissionDateDescTrainerLeaveIdDesc(String trainerId);
    List<TrainerLeave> findAllByOrderBySubmissionDateDescTrainerLeaveIdDesc();

    @Query("SELECT l FROM TrainerLeave l WHERE l.trainer.trainerId = :trainerId " +
           "AND l.leaveStatus = :status AND l.fromDate <= :toDate AND l.toDate >= :fromDate")
    List<TrainerLeave> findOverlapping(
        @Param("trainerId") String trainerId,
        @Param("status") LeaveStatus status,
        @Param("fromDate") LocalDate fromDate,
        @Param("toDate") LocalDate toDate);
}
