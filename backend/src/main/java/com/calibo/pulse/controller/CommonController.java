package com.calibo.pulse.controller;

import com.calibo.pulse.entity.*;
import com.calibo.pulse.entity.enums.Role;
import com.calibo.pulse.repository.*;
import com.calibo.pulse.service.CurrentUserService;
import com.calibo.pulse.service.NotificationService;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api")
public class CommonController {

    private final NotificationService notificationService;
    private final HolidayRepository holidayRepo;
    private final BatchRepository batchRepo;
    private final LearnerRepository learnerRepo;
    private final TrainerBatchRepository trainerBatchRepo;
    private final CurrentUserService currentUserService;

    public CommonController(NotificationService notificationService,
                            HolidayRepository holidayRepo,
                            BatchRepository batchRepo,
                            LearnerRepository learnerRepo,
                            TrainerBatchRepository trainerBatchRepo,
                            CurrentUserService currentUserService) {
        this.notificationService = notificationService;
        this.holidayRepo = holidayRepo;
        this.batchRepo = batchRepo;
        this.learnerRepo = learnerRepo;
        this.trainerBatchRepo = trainerBatchRepo;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/notifications")
    public Map<String, Object> myNotifications() {
        User u = currentUserService.requireUser();
        return Map.of(
            "unreadCount", notificationService.getUnreadCount(u.getUserId()),
            "items", notificationService.getForUser(u.getUserId())
        );
    }

    @GetMapping("/notifications/unread-count")
    public Map<String, Object> unreadCount() {
        User u = currentUserService.requireUser();
        return Map.of("unreadCount", notificationService.getUnreadCount(u.getUserId()));
    }

    @PutMapping("/notifications/{id}/read")
    public Map<String, Object> markRead(@PathVariable String id) {
        User u = currentUserService.requireUser();
        return notificationService.markRead(id, u.getUserId());
    }

    @PutMapping("/notifications/read-all")
    public Map<String, Object> markAllRead() {
        User u = currentUserService.requireUser();
        return Map.of("updated", notificationService.markAllRead(u.getUserId()));
    }

    @GetMapping("/holidays")
    public List<Map<String, Object>> holidays() {
        return holidayRepo.findAllByOrderByHolidayDateAsc().stream().map(h -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("holidayId", h.getHolidayId());
            m.put("holidayDate", h.getHolidayDate().toString());
            m.put("holidayName", h.getHolidayName());
            m.put("applicableTo", h.getApplicableTo());
            m.put("description", h.getDescription());
            return m;
        }).toList();
    }

    @GetMapping("/search")
    public Map<String, Object> globalSearch(@RequestParam(defaultValue = "") String q) {
        User u = currentUserService.requireUser();
        String query = q.trim().toLowerCase();
        List<Map<String, Object>> learners = new ArrayList<>();
        List<Map<String, Object>> batches = new ArrayList<>();

        if (query.length() >= 2) {
            if (u.getRole() == Role.ADMIN) {
                for (Batch b : batchRepo.findAll()) {
                    if (b.getBatchName().toLowerCase().contains(query) ||
                        b.getBatchId().toLowerCase().contains(query) ||
                        b.getCourseName().toLowerCase().contains(query)) {
                        batches.add(Map.of("batchId", b.getBatchId(), "batchName", b.getBatchName(), "courseName", b.getCourseName()));
                    }
                }
                for (Learner l : learnerRepo.findAll()) {
                    if (l.getUser().getFullName().toLowerCase().contains(query) ||
                        l.getLearnerId().toLowerCase().contains(query) ||
                        l.getUser().getEmail().toLowerCase().contains(query)) {
                        learners.add(Map.of(
                            "learnerId", l.getLearnerId(),
                            "fullName", l.getUser().getFullName(),
                            "email", l.getUser().getEmail(),
                            "batchId", l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchId() : ""
                        ));
                    }
                }
            } else if (u.getRole() == Role.TRAINER) {
                Trainer t = currentUserService.requireTrainer();
                List<String> assignedIds = trainerBatchRepo.findByTrainerTrainerIdAndActiveTrue(t.getTrainerId())
                    .stream().map(tb -> tb.getBatch().getBatchId()).toList();
                for (Batch b : batchRepo.findAllById(assignedIds)) {
                    if (b.getBatchName().toLowerCase().contains(query) ||
                        b.getBatchId().toLowerCase().contains(query) ||
                        b.getCourseName().toLowerCase().contains(query)) {
                        batches.add(Map.of("batchId", b.getBatchId(), "batchName", b.getBatchName(), "courseName", b.getCourseName()));
                    }
                }
                for (String bid : assignedIds) {
                    for (Learner l : learnerRepo.findByCurrentBatchBatchId(bid)) {
                        if (l.getUser().getFullName().toLowerCase().contains(query) ||
                            l.getLearnerId().toLowerCase().contains(query) ||
                            l.getUser().getEmail().toLowerCase().contains(query)) {
                            learners.add(Map.of(
                                "learnerId", l.getLearnerId(),
                                "fullName", l.getUser().getFullName(),
                                "email", l.getUser().getEmail(),
                                "batchId", bid
                            ));
                        }
                    }
                }
            }
        }
        return Map.of("learners", learners.stream().limit(8).toList(), "batches", batches.stream().limit(6).toList());
    }
}
