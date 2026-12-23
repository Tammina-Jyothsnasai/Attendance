package com.calibo.pulse.repository;

import com.calibo.pulse.entity.Trainer;
import com.calibo.pulse.entity.enums.AccountStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TrainerRepository extends JpaRepository<Trainer, String> {
    Optional<Trainer> findByUserUserId(String userId);
    List<Trainer> findByAccountStatus(AccountStatus status);
    long countByAccountStatus(AccountStatus status);
}
