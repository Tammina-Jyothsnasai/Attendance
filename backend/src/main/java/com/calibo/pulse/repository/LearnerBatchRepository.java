package com.calibo.pulse.repository;

import com.calibo.pulse.entity.LearnerBatch;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LearnerBatchRepository extends JpaRepository<LearnerBatch, Long> {
    Optional<LearnerBatch> findByLearnerLearnerIdAndActiveTrue(String learnerId);
    List<LearnerBatch> findByLearnerLearnerIdOrderByAssignedDateDesc(String learnerId);
    List<LearnerBatch> findByBatchBatchIdAndActiveTrue(String batchId);
    boolean existsByLearnerLearnerIdAndBatchBatchIdAndActiveTrue(String learnerId, String batchId);
}
