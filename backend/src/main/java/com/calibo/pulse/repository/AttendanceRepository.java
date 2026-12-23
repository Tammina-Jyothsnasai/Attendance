package com.calibo.pulse.repository;

import com.calibo.pulse.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, String> {
    Optional<Attendance> findByLearnerLearnerIdAndBatchBatchIdAndAttendanceDate(
        String learnerId, String batchId, LocalDate attendanceDate);
    List<Attendance> findByBatchBatchIdAndAttendanceDateOrderByLearnerLearnerIdAsc(
        String batchId, LocalDate attendanceDate);
    List<Attendance> findByBatchBatchIdOrderByAttendanceDateDescLearnerLearnerIdAsc(String batchId);
    List<Attendance> findByBatchBatchIdAndAttendanceDateBetweenOrderByAttendanceDateAsc(
        String batchId, LocalDate from, LocalDate to);
    List<Attendance> findByLearnerLearnerIdOrderByAttendanceDateDesc(String learnerId);
    List<Attendance> findByLearnerLearnerIdOrderByAttendanceDateAsc(String learnerId);
    List<Attendance> findByLearnerLearnerIdAndAttendanceDateBetweenOrderByAttendanceDateAsc(
        String learnerId, LocalDate from, LocalDate to);
    List<Attendance> findByAttendanceDate(LocalDate attendanceDate);
    List<Attendance> findByAttendanceDateBetweenOrderByAttendanceDateAsc(LocalDate from, LocalDate to);
    List<Attendance> findByBatchBatchIdInOrderByAttendanceDateDesc(List<String> batchIds);
    List<Attendance> findByBatchBatchIdInAndAttendanceDate(List<String> batchIds, LocalDate date);
    boolean existsByBatchBatchIdAndAttendanceDate(String batchId, LocalDate date);
    List<Attendance> findTop30ByOrderByUpdatedAtDesc();

    @Query("SELECT MAX(a.attendanceDate) FROM Attendance a")
    LocalDate findLatestAttendanceDate();

    @Query("SELECT MAX(a.attendanceDate) FROM Attendance a WHERE a.batch.batchId IN :batchIds")
    LocalDate findLatestAttendanceDateForBatches(@Param("batchIds") List<String> batchIds);

    @Query("SELECT DISTINCT a.attendanceDate FROM Attendance a ORDER BY a.attendanceDate ASC")
    List<LocalDate> findDistinctAttendanceDates();
}
