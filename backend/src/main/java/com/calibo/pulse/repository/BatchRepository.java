package com.calibo.pulse.repository;

import com.calibo.pulse.entity.Batch;
import com.calibo.pulse.entity.enums.BatchStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BatchRepository extends JpaRepository<Batch, String> {
    List<Batch> findByBatchStatus(BatchStatus status);
    long countByBatchStatus(BatchStatus status);
    List<Batch> findByPrimaryTrainerTrainerId(String trainerId);
    boolean existsByBatchNameIgnoreCase(String batchName);
}
