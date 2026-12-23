package com.calibo.pulse.service;

import com.calibo.pulse.entity.Learner;
import com.calibo.pulse.entity.Trainer;
import com.calibo.pulse.entity.User;
import com.calibo.pulse.exception.ApiException;
import com.calibo.pulse.repository.LearnerRepository;
import com.calibo.pulse.repository.TrainerBatchRepository;
import com.calibo.pulse.repository.TrainerRepository;
import com.calibo.pulse.security.CustomUserDetails;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class CurrentUserService {

    private final TrainerRepository trainerRepository;
    private final LearnerRepository learnerRepository;
    private final TrainerBatchRepository trainerBatchRepository;

    public CurrentUserService(TrainerRepository trainerRepository,
                              LearnerRepository learnerRepository,
                              TrainerBatchRepository trainerBatchRepository) {
        this.trainerRepository = trainerRepository;
        this.learnerRepository = learnerRepository;
        this.trainerBatchRepository = trainerBatchRepository;
    }

    public User requireUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof CustomUserDetails cud)) {
            throw ApiException.unauthorized("Authentication required.");
        }
        return cud.getUser();
    }

    public Trainer requireTrainer() {
        User u = requireUser();
        return trainerRepository.findByUserUserId(u.getUserId())
            .orElseThrow(() -> ApiException.forbidden("Trainer profile not found for current account."));
    }

    public Learner requireLearner() {
        User u = requireUser();
        return learnerRepository.findByUserUserId(u.getUserId())
            .orElseThrow(() -> ApiException.forbidden("Learner profile not found for current account."));
    }

    public void assertTrainerAssignedToBatch(String trainerId, String batchId) {
        boolean assigned = trainerBatchRepository.existsByTrainerTrainerIdAndBatchBatchIdAndActiveTrue(trainerId, batchId);
        if (!assigned) {
            throw ApiException.forbidden("You are not authorized to access batch " + batchId + ".");
        }
    }
}
