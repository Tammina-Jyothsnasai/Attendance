package com.calibo.pulse.service;

import com.calibo.pulse.entity.Trainer;
import com.calibo.pulse.entity.TrainerLeave;
import com.calibo.pulse.entity.User;
import com.calibo.pulse.entity.enums.LeaveStatus;
import com.calibo.pulse.entity.enums.LeaveType;
import com.calibo.pulse.exception.ApiException;
import com.calibo.pulse.repository.TrainerLeaveRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class TrainerLeaveService {

    private static final DateTimeFormatter DISPLAY_DATE = DateTimeFormatter.ofPattern("dd-MMM-yyyy");

    private final TrainerLeaveRepository repo;
    private final NotificationService notificationService;
    private final IdGeneratorService idGen;

    public TrainerLeaveService(TrainerLeaveRepository repo,
                               NotificationService notificationService,
                               IdGeneratorService idGen) {
        this.repo = repo;
        this.notificationService = notificationService;
        this.idGen = idGen;
    }

    @Transactional
    public Map<String, Object> apply(Trainer trainer,
                                     LeaveType leaveType,
                                     LocalDate fromDate,
                                     LocalDate toDate,
                                     String reason) {
        if (fromDate == null || toDate == null || toDate.isBefore(fromDate)) {
            throw ApiException.badRequest("Invalid leave dates: 'To Date' must be on or after 'From Date'.");
        }
        if (leaveType == LeaveType.HALF_DAY && !fromDate.equals(toDate)) {
            throw ApiException.badRequest("Half Day leave must use the same From Date and To Date.");
        }
        if (reason == null || reason.trim().length() < 3) {
            throw ApiException.badRequest("Please enter a valid reason for your leave request.");
        }
        if (!repo.findOverlapping(trainer.getTrainerId(), LeaveStatus.APPROVED, fromDate, toDate).isEmpty()) {
            throw ApiException.conflict("These dates overlap with an already approved leave request.");
        }
        if (!repo.findOverlapping(trainer.getTrainerId(), LeaveStatus.PENDING, fromDate, toDate).isEmpty()) {
            throw ApiException.conflict("You already have a pending leave request covering these dates.");
        }

        TrainerLeave tl = new TrainerLeave();
        tl.setTrainerLeaveId(idGen.nextId("TrainerLeave", "trainerLeaveId", "TLV", 3));
        tl.setTrainer(trainer);
        tl.setLeaveType(leaveType);
        tl.setFromDate(fromDate);
        tl.setToDate(toDate);
        tl.setReason(reason.trim());
        tl.setLeaveStatus(LeaveStatus.PENDING);
        tl.setSubmissionDate(LocalDate.now());
        tl.setReviewerRemarks("Awaiting admin review.");
        repo.save(tl);

        notificationService.notifyAdmins(
            "Trainer Leave Request",
            trainer.getUser().getFullName() + " requested " + leaveType.getLabel() +
                " leave from " + fromDate.format(DISPLAY_DATE) + " to " + toDate.format(DISPLAY_DATE) + ".",
            null,
            null,
            null
        );

        return toDto(tl);
    }

    @Transactional
    public Map<String, Object> cancel(String id, Trainer trainer) {
        TrainerLeave tl = repo.findById(id)
            .orElseThrow(() -> ApiException.notFound("Trainer leave request not found."));
        if (!tl.getTrainer().getTrainerId().equals(trainer.getTrainerId())) {
            throw ApiException.forbidden("You can only cancel your own leave requests.");
        }
        if (tl.getLeaveStatus() != LeaveStatus.PENDING) {
            throw ApiException.badRequest("Only pending requests can be cancelled.");
        }
        tl.setLeaveStatus(LeaveStatus.CANCELLED);
        tl.setReviewerRemarks("Cancelled by trainer.");
        tl.setReviewedAt(LocalDateTime.now());
        repo.save(tl);
        return toDto(tl);
    }

    @Transactional
    public Map<String, Object> review(String id, LeaveStatus decision, String remarks, User admin) {
        if (decision != LeaveStatus.APPROVED && decision != LeaveStatus.REJECTED) {
            throw ApiException.badRequest("Decision must be APPROVED or REJECTED.");
        }
        TrainerLeave tl = repo.findById(id)
            .orElseThrow(() -> ApiException.notFound("Trainer leave request not found."));
        if (tl.getLeaveStatus() != LeaveStatus.PENDING) {
            throw ApiException.badRequest("Only pending requests can be reviewed.");
        }

        String finalRemarks = (remarks == null || remarks.isBlank())
            ? (decision == LeaveStatus.APPROVED ? "Approved." : "Rejected.")
            : remarks.trim();

        tl.setLeaveStatus(decision);
        tl.setReviewedByUser(admin);
        tl.setReviewerRemarks(finalRemarks);
        tl.setReviewedAt(LocalDateTime.now());
        repo.save(tl);

        String dateText = tl.getFromDate().equals(tl.getToDate())
            ? tl.getFromDate().format(DISPLAY_DATE)
            : tl.getFromDate().format(DISPLAY_DATE) + " to " + tl.getToDate().format(DISPLAY_DATE);

        notificationService.create(
            tl.getTrainer().getUser(),
            decision == LeaveStatus.APPROVED ? "Leave Approved" : "Leave Rejected",
            decision == LeaveStatus.APPROVED
                ? "Your leave request for " + dateText + " has been approved."
                : "Your leave request for " + dateText + " has been rejected. Remarks: " + finalRemarks,
            null,
            null,
            null
        );
        return toDto(tl);
    }

    public List<Map<String, Object>> listForTrainer(String trainerId) {
        return repo.findByTrainerTrainerIdOrderBySubmissionDateDescTrainerLeaveIdDesc(trainerId)
            .stream().map(this::toDto).toList();
    }

    public Map<String, Long> summaryForTrainer(String trainerId) {
        List<TrainerLeave> list = repo.findByTrainerTrainerIdOrderBySubmissionDateDescTrainerLeaveIdDesc(trainerId);
        Map<String, Long> m = new LinkedHashMap<>();
        m.put("pending", list.stream().filter(l -> l.getLeaveStatus() == LeaveStatus.PENDING).count());
        m.put("approved", list.stream().filter(l -> l.getLeaveStatus() == LeaveStatus.APPROVED).count());
        m.put("rejected", list.stream().filter(l -> l.getLeaveStatus() == LeaveStatus.REJECTED).count());
        m.put("cancelled", list.stream().filter(l -> l.getLeaveStatus() == LeaveStatus.CANCELLED).count());
        m.put("total", (long) list.size());
        return m;
    }

    public List<Map<String, Object>> listAll(String status) {
        return repo.findAllByOrderBySubmissionDateDescTrainerLeaveIdDesc().stream()
            .filter(l -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)
                || l.getLeaveStatus().name().equalsIgnoreCase(status))
            .map(this::toDto)
            .toList();
    }

    public Map<String, Object> toDto(TrainerLeave l) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("trainerLeaveId", l.getTrainerLeaveId());
        m.put("trainerId", l.getTrainer().getTrainerId());
        m.put("trainerName", l.getTrainer().getUser().getFullName());
        m.put("trainerEmail", l.getTrainer().getUser().getEmail());
        m.put("leaveType", l.getLeaveType().name());
        m.put("leaveTypeLabel", l.getLeaveType().getLabel());
        m.put("fromDate", l.getFromDate().toString());
        m.put("toDate", l.getToDate().toString());
        m.put("daysCount", ChronoUnit.DAYS.between(l.getFromDate(), l.getToDate()) + 1);
        m.put("reason", l.getReason());
        m.put("leaveStatus", l.getLeaveStatus().name());
        m.put("leaveStatusLabel", l.getLeaveStatus().getLabel());
        m.put("reviewerName", l.getReviewedByUser() != null ? l.getReviewedByUser().getFullName() : null);
        m.put("reviewerRemarks", l.getReviewerRemarks());
        m.put("submissionDate", l.getSubmissionDate() != null ? l.getSubmissionDate().toString() : null);
        m.put("reviewedAt", l.getReviewedAt() != null ? l.getReviewedAt().toString() : null);
        return m;
    }
}
