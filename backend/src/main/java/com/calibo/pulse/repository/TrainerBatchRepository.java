package com.calibo.pulse.repository;

import com.calibo.pulse.entity.TrainerBatch;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TrainerBatchRepository extends JpaRepository<TrainerBatch, Long> {
    List<TrainerBatch> findByTrainerTrainerIdAndActiveTrue(String trainerId);
    List<TrainerBatch> findByBatchBatchIdAndActiveTrue(String batchId);
    Optional<TrainerBatch> findByTrainerTrainerIdAndBatchBatchId(String trainerId, String batchId);
    boolean existsByTrainerTrainerIdAndBatchBatchIdAndActiveTrue(String trainerId, String batchId);
}
