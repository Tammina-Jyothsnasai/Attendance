package com.calibo.pulse.repository;

import com.calibo.pulse.entity.Learner;
import com.calibo.pulse.entity.enums.AccountStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LearnerRepository extends JpaRepository<Learner, String> {
    Optional<Learner> findByUserUserId(String userId);
    List<Learner> findByCurrentBatchBatchId(String batchId);
    List<Learner> findByCurrentBatchBatchIdAndAccountStatus(String batchId, AccountStatus status);
    long countByCurrentBatchBatchIdAndAccountStatus(String batchId, AccountStatus status);
    long countByAccountStatus(AccountStatus status);
    List<Learner> findByAccountStatus(AccountStatus status);
}
