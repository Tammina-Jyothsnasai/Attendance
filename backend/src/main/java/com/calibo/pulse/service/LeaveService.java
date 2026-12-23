package com.calibo.pulse.service;

import com.calibo.pulse.entity.*;
import com.calibo.pulse.entity.enums.*;
import com.calibo.pulse.exception.ApiException;
import com.calibo.pulse.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class LeaveService {

    private static final DateTimeFormatter DISPLAY_DATE = DateTimeFormatter.ofPattern("dd-MMM-yyyy");

    private final LeaveApplicationRepository leaveRepo;
    private final LeaveApprovalRepository approvalRepo;
    private final AttendanceRepository attendanceRepo;
    private final AttendanceAuditLogRepository auditRepo;
    private final HolidayRepository holidayRepo;
    private final NotificationService notificationService;
    private final SettingsService settingsService;
    private final IdGeneratorService idGenerator;

    public LeaveService(LeaveApplicationRepository leaveRepo,
                        LeaveApprovalRepository approvalRepo,
                        AttendanceRepository attendanceRepo,
                        AttendanceAuditLogRepository auditRepo,
                        HolidayRepository holidayRepo,
                        NotificationService notificationService,
                        SettingsService settingsService,
                        IdGeneratorService idGenerator) {
        this.leaveRepo = leaveRepo;
        this.approvalRepo = approvalRepo;
        this.attendanceRepo = attendanceRepo;
        this.auditRepo = auditRepo;
        this.holidayRepo = holidayRepo;
        this.notificationService = notificationService;
        this.settingsService = settingsService;
        this.idGenerator = idGenerator;
    }

    @Transactional
    public Map<String, Object> applyForLeave(Learner learner,
                                             LeaveType leaveType,
                                             LocalDate fromDate,
                                             LocalDate toDate,
                                             String reason,
                                             String documentName,
                                             String documentPath) {
        if (learner.getAccountStatus() != AccountStatus.ACTIVE) {
            throw ApiException.forbidden("Inactive learners cannot apply for leave.");
        }
        if (learner.getCurrentBatch() == null) {
            throw ApiException.badRequest("You are not assigned to an active batch.");
        }
        if (fromDate == null || toDate == null || toDate.isBefore(fromDate)) {
            throw ApiException.badRequest("Invalid leave dates: 'To Date' must be on or after 'From Date'.");
        }
        if (leaveType == LeaveType.HALF_DAY && !fromDate.equals(toDate)) {
            throw ApiException.badRequest("Half Day leave must have the same From Date and To Date.");
        }
        if (reason == null || reason.trim().length() < 3) {
            throw ApiException.badRequest("Please provide a valid reason for your leave application.");
        }

        // Check configurable past-date policy
        String pastPolicy = settingsService.get(SettingsService.KEY_PAST_DATE_LEAVE_POLICY, "ALLOW");
        LocalDate today = LocalDate.now();
        if (fromDate.isBefore(today)) {
            if ("DISALLOW".equalsIgnoreCase(pastPolicy)) {
                throw ApiException.badRequest("Academy policy does not allow leave applications for past dates.");
            } else if ("WITHIN_DAYS".equalsIgnoreCase(pastPolicy)) {
                int maxDays = settingsService.getInt(SettingsService.KEY_PAST_DATE_LEAVE_MAX_DAYS, 7);
                if (ChronoUnit.DAYS.between(fromDate, today) > maxDays) {
                    throw ApiException.badRequest("Past-date leave applications are only allowed within " + maxDays + " day(s).");
                }
            }
        }

        // Prevent overlapping approved leave
        List<LeaveApplication> overlappingApproved = leaveRepo.findOverlappingLeaves(
            learner.getLearnerId(), LeaveStatus.APPROVED, fromDate, toDate);
        if (!overlappingApproved.isEmpty()) {
            throw ApiException.conflict("Leave dates overlap with an already approved leave application (" +
                overlappingApproved.get(0).getLeaveApplicationId() + ").");
        }

        // Also prevent duplicate overlapping pending leave
        List<LeaveApplication> overlappingPending = leaveRepo.findOverlappingLeaves(
            learner.getLearnerId(), LeaveStatus.PENDING, fromDate, toDate);
        if (!overlappingPending.isEmpty()) {
            throw ApiException.conflict("You already have a pending leave application (" +
                overlappingPending.get(0).getLeaveApplicationId() + ") covering these dates.");
        }

        LeaveApplication app = new LeaveApplication();
        app.setLeaveApplicationId(idGenerator.nextId("LeaveApplication", "leaveApplicationId", "LEV", 3));
        app.setLearner(learner);
        app.setBatch(learner.getCurrentBatch());
        app.setLeaveType(leaveType);
        app.setFromDate(fromDate);
        app.setToDate(toDate);
        app.setReason(reason.trim());
        app.setDocumentName(documentName);
        app.setDocumentPath(documentPath);
        app.setLeaveStatus(LeaveStatus.PENDING);
        app.setSubmissionDate(today);
        app.setReviewerRemarks("Awaiting review.");
        leaveRepo.save(app);

        // Notify learner (pending acknowledgment)
        notificationService.create(
            learner.getUser(),
            "Leave Application Pending",
            "Your leave application (" + app.getLeaveApplicationId() + ") is awaiting approval.",
            app,
            learner.getCurrentBatch().getBatchId(),
            null
        );

        // Notify batch trainer
        Trainer primary = learner.getCurrentBatch().getPrimaryTrainer();
        if (primary != null && primary.getUser() != null) {
            notificationService.create(
                primary.getUser(),
                "New Leave Request",
                learner.getUser().getFullName() + " applied for " + leaveType.getLabel() +
                    " leave from " + fromDate.format(DISPLAY_DATE) + " to " + toDate.format(DISPLAY_DATE) + ".",
                app,
                learner.getCurrentBatch().getBatchId(),
                null
            );
        }

        return toDto(app);
    }

    @Transactional
    public Map<String, Object> cancelLeave(String leaveId, Learner learner) {
        LeaveApplication app = leaveRepo.findById(leaveId)
            .orElseThrow(() -> ApiException.notFound("Leave application not found: " + leaveId));

        if (!app.getLearner().getLearnerId().equals(learner.getLearnerId())) {
            throw ApiException.forbidden("You can only cancel your own leave applications.");
        }
        if (app.getLeaveStatus() != LeaveStatus.PENDING) {
            throw ApiException.badRequest("Only pending leave applications can be cancelled. Current status: " + app.getLeaveStatus().getLabel());
        }

        app.setLeaveStatus(LeaveStatus.CANCELLED);
        app.setReviewerRemarks("Cancelled by learner.");
        app.setReviewedAt(LocalDateTime.now());
        leaveRepo.save(app);

        LeaveApproval approval = new LeaveApproval();
        approval.setLeaveApplication(app);
        approval.setReviewerUser(learner.getUser());
        approval.setReviewerRole(Role.LEARNER);
        approval.setDecision(LeaveStatus.CANCELLED);
        approval.setRemarks("Cancelled by learner.");
        approvalRepo.save(approval);

        return toDto(app);
    }

    @Transactional
    public Map<String, Object> reviewLeave(String leaveId,
                                           LeaveStatus decision,
                                           String remarks,
                                           User reviewer,
                                           Trainer reviewerTrainer) {
        if (decision != LeaveStatus.APPROVED && decision != LeaveStatus.REJECTED) {
            throw ApiException.badRequest("Decision must be APPROVED or REJECTED.");
        }

        LeaveApplication app = leaveRepo.findById(leaveId)
            .orElseThrow(() -> ApiException.notFound("Leave application not found: " + leaveId));

        if (app.getLeaveStatus() != LeaveStatus.PENDING) {
            throw ApiException.badRequest("Only pending leave requests can be reviewed. Current status: " + app.getLeaveStatus().getLabel());
        }

        if (reviewer.getRole() == Role.LEARNER) {
            throw ApiException.forbidden("Learners cannot approve or reject leave applications.");
        }

        // Check Admin-configured leave approval authority
        if (reviewer.getRole() == Role.TRAINER) {
            String authority = settingsService.get(SettingsService.KEY_LEAVE_APPROVAL_AUTHORITY, "TRAINER_AND_ADMIN");
            if ("ADMIN_ONLY".equalsIgnoreCase(authority)) {
                throw ApiException.forbidden("Leave approval is currently restricted to Administrators only.");
            }
        }

        // Overlap check before approving
        if (decision == LeaveStatus.APPROVED) {
            List<LeaveApplication> overlaps = leaveRepo.findOverlappingLeaves(
                app.getLearner().getLearnerId(), LeaveStatus.APPROVED, app.getFromDate(), app.getToDate());
            if (!overlaps.isEmpty()) {
                throw ApiException.conflict("Cannot approve: overlaps with existing approved leave " +
                    overlaps.get(0).getLeaveApplicationId() + ".");
            }
        }

        String finalRemarks = (remarks == null || remarks.isBlank())
            ? (decision == LeaveStatus.APPROVED ? "Approved." : "Rejected.")
            : remarks.trim();

        app.setLeaveStatus(decision);
        app.setReviewedByUser(reviewer);
        app.setReviewedByTrainer(reviewerTrainer);
        app.setReviewerRemarks(finalRemarks);
        app.setReviewedAt(LocalDateTime.now());
        leaveRepo.save(app);

        // Save approval audit record
        LeaveApproval approval = new LeaveApproval();
        approval.setLeaveApplication(app);
        approval.setReviewerUser(reviewer);
        approval.setReviewerRole(reviewer.getRole());
        approval.setDecision(decision);
        approval.setRemarks(finalRemarks);
        approvalRepo.save(approval);

        // Automatically reflect Approved Leave into attendance records
        if (decision == LeaveStatus.APPROVED) {
            reflectApprovedLeaveInAttendance(app, reviewer, reviewerTrainer);
        } else {
            clearPendingAttendanceOnRejection(app, reviewer);
        }

        // Send notification to learner
        String dateText = app.getFromDate().equals(app.getToDate())
            ? app.getFromDate().format(DISPLAY_DATE)
            : app.getFromDate().format(DISPLAY_DATE) + " to " + app.getToDate().format(DISPLAY_DATE);

        if (decision == LeaveStatus.APPROVED) {
            notificationService.create(
                app.getLearner().getUser(),
                "Leave Approved",
                "Your leave request for " + dateText + " has been approved.",
                app,
                app.getBatch().getBatchId(),
                null
            );
        } else {
            notificationService.create(
                app.getLearner().getUser(),
                "Leave Rejected",
                "Your leave request for " + dateText + " has been rejected. Please check the reviewer remarks.",
                app,
                app.getBatch().getBatchId(),
                null
            );
        }

        return toDto(app);
    }

    private void reflectApprovedLeaveInAttendance(LeaveApplication app, User reviewer, Trainer reviewerTrainer) {
        Set<LocalDate> holidays = new HashSet<>();
        for (Holiday h : holidayRepo.findByHolidayDateBetweenOrderByHolidayDateAsc(app.getFromDate(), app.getToDate())) {
            if ("All Batches".equalsIgnoreCase(h.getApplicableTo()) ||
                app.getBatch().getBatchId().equalsIgnoreCase(h.getApplicableTo())) {
                holidays.add(h.getHolidayDate());
            }
        }

        LocalDate d = app.getFromDate();
        while (!d.isAfter(app.getToDate())) {
            if (!holidays.contains(d)) {
                Attendance existing = attendanceRepo
                    .findByLearnerLearnerIdAndBatchBatchIdAndAttendanceDate(
                        app.getLearner().getLearnerId(), app.getBatch().getBatchId(), d)
                    .orElse(null);

                if (existing == null) {
                    Attendance a = new Attendance();
                    a.setAttendanceId(idGenerator.nextId("Attendance", "attendanceId", "ATT", 4));
                    a.setLearner(app.getLearner());
                    a.setBatch(app.getBatch());
                    a.setAttendanceDate(d);
                    a.setStatus(AttendanceStatus.ON_LEAVE);
                    a.setMarkedByTrainer(reviewerTrainer != null ? reviewerTrainer : app.getBatch().getPrimaryTrainer());
                    a.setMarkedByUser(reviewer);
                    a.setLeaveApplication(app);
                    a.setRemarks("Approved leave (" + app.getLeaveApplicationId() + ")");
                    a.setDemoData(false);
                    attendanceRepo.save(a);
                } else {
                    AttendanceStatus prev = existing.getStatus();
                    String prevRem = existing.getRemarks();
                    existing.setStatus(AttendanceStatus.ON_LEAVE);
                    existing.setLeaveApplication(app);
                    existing.setRemarks("Approved leave (" + app.getLeaveApplicationId() + ")");
                    existing.setMarkedByUser(reviewer);
                    attendanceRepo.save(existing);

                    AttendanceAuditLog log = new AttendanceAuditLog();
                    log.setAttendance(existing);
                    log.setLearnerId(app.getLearner().getLearnerId());
                    log.setBatchId(app.getBatch().getBatchId());
                    log.setAttendanceDate(d);
                    log.setPreviousStatus(prev);
                    log.setNewStatus(AttendanceStatus.ON_LEAVE);
                    log.setPreviousRemarks(prevRem);
                    log.setNewRemarks(existing.getRemarks());
                    log.setChangeReason("Leave application " + app.getLeaveApplicationId() + " approved");
                    log.setModifiedByUser(reviewer);
                    log.setModifiedByRole(reviewer.getRole().name());
                    auditRepo.save(log);
                }
            }
            d = d.plusDays(1);
        }
    }

    private void clearPendingAttendanceOnRejection(LeaveApplication app, User reviewer) {
        LocalDate d = app.getFromDate();
        while (!d.isAfter(app.getToDate())) {
            Attendance existing = attendanceRepo
                .findByLearnerLearnerIdAndBatchBatchIdAndAttendanceDate(
                    app.getLearner().getLearnerId(), app.getBatch().getBatchId(), d)
                .orElse(null);
            if (existing != null && existing.getStatus() == AttendanceStatus.PENDING) {
                String prevRem = existing.getRemarks();
                existing.setStatus(AttendanceStatus.ABSENT);
                existing.setRemarks("Leave " + app.getLeaveApplicationId() + " rejected");
                existing.setMarkedByUser(reviewer);
                attendanceRepo.save(existing);

                AttendanceAuditLog log = new AttendanceAuditLog();
                log.setAttendance(existing);
                log.setLearnerId(app.getLearner().getLearnerId());
                log.setBatchId(app.getBatch().getBatchId());
                log.setAttendanceDate(d);
                log.setPreviousStatus(AttendanceStatus.PENDING);
                log.setNewStatus(AttendanceStatus.ABSENT);
                log.setPreviousRemarks(prevRem);
                log.setNewRemarks(existing.getRemarks());
                log.setChangeReason("Leave application " + app.getLeaveApplicationId() + " rejected");
                log.setModifiedByUser(reviewer);
                log.setModifiedByRole(reviewer.getRole().name());
                auditRepo.save(log);
            }
            d = d.plusDays(1);
        }
    }

    public Map<String, Object> toDto(LeaveApplication l) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("leaveApplicationId", l.getLeaveApplicationId());
        m.put("learnerId", l.getLearner().getLearnerId());
        m.put("learnerName", l.getLearner().getUser().getFullName());
        m.put("learnerEmail", l.getLearner().getUser().getEmail());
        m.put("batchId", l.getBatch().getBatchId());
        m.put("batchName", l.getBatch().getBatchName());
        m.put("courseName", l.getBatch().getCourseName());
        m.put("leaveType", l.getLeaveType().name());
        m.put("leaveTypeLabel", l.getLeaveType().getLabel());
        m.put("fromDate", l.getFromDate().toString());
        m.put("toDate", l.getToDate().toString());
        m.put("daysCount", ChronoUnit.DAYS.between(l.getFromDate(), l.getToDate()) + 1);
        m.put("reason", l.getReason());
        m.put("documentName", l.getDocumentName());
        m.put("documentPath", l.getDocumentPath());
        m.put("leaveStatus", l.getLeaveStatus().name());
        m.put("leaveStatusLabel", l.getLeaveStatus().getLabel());
        m.put("reviewedByTrainerId", l.getReviewedByTrainer() != null ? l.getReviewedByTrainer().getTrainerId() : null);
        m.put("reviewerName", l.getReviewedByUser() != null ? l.getReviewedByUser().getFullName()
            : (l.getReviewedByTrainer() != null ? l.getReviewedByTrainer().getUser().getFullName() : null));
        m.put("reviewerRemarks", l.getReviewerRemarks());
        m.put("submissionDate", l.getSubmissionDate() != null ? l.getSubmissionDate().toString() : null);
        m.put("reviewedAt", l.getReviewedAt() != null ? l.getReviewedAt().toString() : null);
        return m;
    }
}
