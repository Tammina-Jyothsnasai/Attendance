package com.calibo.pulse.controller;

import com.calibo.pulse.entity.*;
import com.calibo.pulse.entity.enums.*;
import com.calibo.pulse.exception.ApiException;
import com.calibo.pulse.repository.*;
import com.calibo.pulse.scheduler.AttendanceReminderScheduler;
import com.calibo.pulse.service.*;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final UserRepository userRepo;
    private final TrainerRepository trainerRepo;
    private final BatchRepository batchRepo;
    private final LearnerRepository learnerRepo;
    private final LearnerBatchRepository learnerBatchRepo;
    private final TrainerBatchRepository trainerBatchRepo;
    private final AttendanceRepository attendanceRepo;
    private final LeaveApplicationRepository leaveRepo;
    private final HolidayRepository holidayRepo;
    private final NotificationRepository notifRepo;
    private final PasswordEncoder passwordEncoder;
    private final IdGeneratorService idGen;
    private final CurrentUserService currentUser;
    private final AttendanceCalculationService calcService;
    private final RiskEngineService riskEngine;
    private final AttendanceService attendanceService;
    private final LeaveService leaveService;
    private final ReportService reportService;
    private final NotificationService notificationService;
    private final SettingsService settingsService;
    private final AttendanceReminderScheduler scheduler;
    private final TrainerLeaveService trainerLeaveService;

    public AdminController(UserRepository userRepo,
                           TrainerRepository trainerRepo,
                           BatchRepository batchRepo,
                           LearnerRepository learnerRepo,
                           LearnerBatchRepository learnerBatchRepo,
                           TrainerBatchRepository trainerBatchRepo,
                           AttendanceRepository attendanceRepo,
                           LeaveApplicationRepository leaveRepo,
                           HolidayRepository holidayRepo,
                           NotificationRepository notifRepo,
                           PasswordEncoder passwordEncoder,
                           IdGeneratorService idGen,
                           CurrentUserService currentUser,
                           AttendanceCalculationService calcService,
                           RiskEngineService riskEngine,
                           AttendanceService attendanceService,
                           LeaveService leaveService,
                           ReportService reportService,
                           NotificationService notificationService,
                           SettingsService settingsService,
                           AttendanceReminderScheduler scheduler,
                           TrainerLeaveService trainerLeaveService) {
        this.userRepo = userRepo;
        this.trainerRepo = trainerRepo;
        this.batchRepo = batchRepo;
        this.learnerRepo = learnerRepo;
        this.learnerBatchRepo = learnerBatchRepo;
        this.trainerBatchRepo = trainerBatchRepo;
        this.attendanceRepo = attendanceRepo;
        this.leaveRepo = leaveRepo;
        this.holidayRepo = holidayRepo;
        this.notifRepo = notifRepo;
        this.passwordEncoder = passwordEncoder;
        this.idGen = idGen;
        this.currentUser = currentUser;
        this.calcService = calcService;
        this.riskEngine = riskEngine;
        this.attendanceService = attendanceService;
        this.leaveService = leaveService;
        this.reportService = reportService;
        this.notificationService = notificationService;
        this.settingsService = settingsService;
        this.scheduler = scheduler;
        this.trainerLeaveService = trainerLeaveService;
    }

    // ─── DASHBOARD ─────────────────────────────────────────────────────────────
    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(@RequestParam(required = false) String date,
                                         @RequestParam(required = false) String batchId) {
        LocalDate refDate = (date != null && !date.isBlank()) ? LocalDate.parse(date)
            : Optional.ofNullable(attendanceRepo.findLatestAttendanceDate()).orElse(LocalDate.now());
        boolean filterBatch = batchId != null && !batchId.isBlank() && !"ALL".equalsIgnoreCase(batchId);
        List<String> scopedBatches = filterBatch ? List.of(batchId) : null;

        List<Attendance> allScoped = filterBatch
            ? attendanceRepo.findByBatchBatchIdOrderByAttendanceDateDescLearnerLearnerIdAsc(batchId)
            : attendanceRepo.findAll();
        List<Attendance> todayScoped = filterBatch
            ? attendanceRepo.findByBatchBatchIdAndAttendanceDateOrderByLearnerLearnerIdAsc(batchId, refDate)
            : attendanceRepo.findByAttendanceDate(refDate);

        AttendanceCalculationService.Stats overallStats = calcService.calculate(allScoped);
        AttendanceCalculationService.Stats todayStats = calcService.calculate(todayScoped);
        double threshold = settingsService.getDouble(SettingsService.KEY_MIN_ATTENDANCE_THRESHOLD, 75.0);

        List<Learner> learners = filterBatch
            ? learnerRepo.findByCurrentBatchBatchIdAndAccountStatus(batchId, AccountStatus.ACTIVE)
            : learnerRepo.findByAccountStatus(AccountStatus.ACTIVE);

        List<Map<String, Object>> lowAttendance = new ArrayList<>();
        for (Learner l : learners) {
            List<Attendance> lRecs = allScoped.stream()
                .filter(a -> a.getLearner().getLearnerId().equals(l.getLearnerId()))
                .toList();
            AttendanceCalculationService.Stats ls = calcService.calculate(lRecs);
            if (ls.countableDays == 0) continue;
            RiskEngineService.RiskAssessment risk = riskEngine.assess(ls, lRecs, threshold);
            if (ls.attendancePercentage < threshold) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("learnerId", l.getLearnerId());
                m.put("learnerName", l.getUser().getFullName());
                m.put("batchId", l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchId() : null);
                m.put("batchName", l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchName() : "Unassigned");
                m.put("attendancePercentage", ls.attendancePercentage);
                m.put("absentDays", ls.absentDays);
                m.put("countableDays", ls.countableDays);
                m.put("riskCategory", risk.riskCategory);
                m.put("color", risk.color);
                m.put("classesToRecover", risk.classesToRecover);
                m.put("trend", risk.trend);
                lowAttendance.add(m);
            }
        }
        lowAttendance.sort(Comparator.comparingDouble(m -> ((Number) m.get("attendancePercentage")).doubleValue()));

        List<LeaveApplication> pendingLeaves = filterBatch
            ? leaveRepo.findByBatchBatchIdInAndLeaveStatus(List.of(batchId), LeaveStatus.PENDING)
            : leaveRepo.findByLeaveStatusOrderBySubmissionDateDesc(LeaveStatus.PENDING);

        Map<String, Object> kpis = new LinkedHashMap<>();
        kpis.put("totalLearners", filterBatch ? learners.size() : learnerRepo.count());
        kpis.put("totalTrainers", trainerRepo.count());
        kpis.put("activeBatches", batchRepo.countByBatchStatus(BatchStatus.ACTIVE));
        kpis.put("presentToday", todayStats.presentDays + todayStats.lateDays);
        kpis.put("presentOnlyToday", todayStats.presentDays);
        kpis.put("lateToday", todayStats.lateDays);
        kpis.put("absentToday", todayStats.absentDays);
        kpis.put("onLeaveToday", todayStats.approvedLeaveDays);
        kpis.put("pendingLeaveRequests", pendingLeaves.size());
        kpis.put("overallAttendancePercentage", overallStats.attendancePercentage);

        List<Map<String, Object>> batchHealth = reportService.getBatchHealth(scopedBatches);
        List<Map<String, Object>> dailyTrend = reportService.getDailyTrend(scopedBatches);

        Map<String, Object> distribution = new LinkedHashMap<>();
        distribution.put("present", overallStats.presentDays);
        distribution.put("late", overallStats.lateDays);
        distribution.put("absent", overallStats.absentDays);
        distribution.put("onLeave", overallStats.approvedLeaveDays);
        distribution.put("pending", overallStats.pendingDays);

        List<Map<String, Object>> recentNotifications = notifRepo.findTop20ByOrderByCreatedAtDesc()
            .stream().limit(6).map(notificationService::toDto).toList();

        List<Map<String, Object>> recentAttendance = attendanceRepo.findTop30ByOrderByUpdatedAtDesc()
            .stream().filter(a -> !filterBatch || a.getBatch().getBatchId().equals(batchId))
            .limit(8).map(attendanceService::toDto).toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("referenceDate", refDate.toString());
        out.put("availableDates", attendanceRepo.findDistinctAttendanceDates().stream().map(LocalDate::toString).toList());
        out.put("kpis", kpis);
        out.put("distribution", distribution);
        out.put("dailyTrend", dailyTrend);
        out.put("batchHealth", batchHealth);
        out.put("lowAttendanceLearners", lowAttendance);
        out.put("pendingLeaves", pendingLeaves.stream().map(leaveService::toDto).toList());
        out.put("activityTimeline", reportService.getActivityTimeline(scopedBatches));
        out.put("recentAttendance", recentAttendance);
        out.put("recentNotifications", recentNotifications);
        out.put("demoData", true);
        return out;
    }

    // ─── BATCHES CRUD ──────────────────────────────────────────────────────────
    @GetMapping("/batches")
    public List<Map<String, Object>> listBatches() {
        List<Batch> batches = batchRepo.findAll();
        batches.sort(Comparator.comparing(Batch::getBatchId));
        return batches.stream().map(this::batchDto).toList();
    }

    @PostMapping("/batches")
    @Transactional
    public Map<String, Object> createBatch(@RequestBody Map<String, String> req) {
        String name = require(req, "batchName");
        String course = require(req, "courseName");
        LocalDate start = LocalDate.parse(require(req, "startDate"));
        LocalDate end = LocalDate.parse(require(req, "endDate"));
        if (end.isBefore(start)) throw ApiException.badRequest("End date must be on or after start date.");
        if (batchRepo.existsByBatchNameIgnoreCase(name)) throw ApiException.conflict("Batch name already exists.");

        Batch b = new Batch();
        b.setBatchId(idGen.nextId("Batch", "batchId", "BAT", 3));
        b.setBatchName(name);
        b.setCourseName(course);
        b.setStartDate(start);
        b.setEndDate(end);
        b.setBatchStatus(BatchStatus.valueOf(req.getOrDefault("batchStatus", "ACTIVE").toUpperCase()));
        b.setDemoData(false);

        String trainerId = req.get("trainerId");
        if (trainerId != null && !trainerId.isBlank()) {
            Trainer t = trainerRepo.findById(trainerId.trim())
                .orElseThrow(() -> ApiException.notFound("Trainer not found: " + trainerId));
            b.setPrimaryTrainer(t);
            batchRepo.save(b);
            ensureTrainerBatch(t, b);
        } else {
            batchRepo.save(b);
        }
        return batchDto(b);
    }

    @PutMapping("/batches/{id}")
    @Transactional
    public Map<String, Object> updateBatch(@PathVariable String id, @RequestBody Map<String, String> req) {
        Batch b = batchRepo.findById(id).orElseThrow(() -> ApiException.notFound("Batch not found."));
        if (req.containsKey("batchName") && !req.get("batchName").isBlank()) b.setBatchName(req.get("batchName").trim());
        if (req.containsKey("courseName") && !req.get("courseName").isBlank()) b.setCourseName(req.get("courseName").trim());
        if (req.containsKey("startDate") && !req.get("startDate").isBlank()) b.setStartDate(LocalDate.parse(req.get("startDate")));
        if (req.containsKey("endDate") && !req.get("endDate").isBlank()) b.setEndDate(LocalDate.parse(req.get("endDate")));
        if (b.getEndDate().isBefore(b.getStartDate())) throw ApiException.badRequest("End date must be on or after start date.");
        if (req.containsKey("batchStatus") && !req.get("batchStatus").isBlank()) {
            b.setBatchStatus(BatchStatus.valueOf(req.get("batchStatus").toUpperCase()));
        }
        if (req.containsKey("trainerId")) {
            String tid = req.get("trainerId");
            if (tid == null || tid.isBlank()) {
                b.setPrimaryTrainer(null);
            } else {
                Trainer t = trainerRepo.findById(tid.trim()).orElseThrow(() -> ApiException.notFound("Trainer not found."));
                b.setPrimaryTrainer(t);
                ensureTrainerBatch(t, b);
            }
        }
        batchRepo.save(b);
        return batchDto(b);
    }

    @GetMapping("/batches/{id}/learners")
    public List<Map<String, Object>> batchLearners(@PathVariable String id) {
        if (!batchRepo.existsById(id)) throw ApiException.notFound("Batch not found.");
        List<Learner> list = learnerRepo.findByCurrentBatchBatchId(id);
        list.sort(Comparator.comparing(Learner::getLearnerId));
        return list.stream().map(this::learnerDto).toList();
    }

    @PostMapping("/batches/{batchId}/assign-trainer")
    @Transactional
    public Map<String, Object> assignTrainer(@PathVariable String batchId, @RequestBody Map<String, String> req) {
        Batch b = batchRepo.findById(batchId).orElseThrow(() -> ApiException.notFound("Batch not found."));
        String tid = require(req, "trainerId");
        Trainer t = trainerRepo.findById(tid).orElseThrow(() -> ApiException.notFound("Trainer not found."));
        ensureTrainerBatch(t, b);
        if (b.getPrimaryTrainer() == null || "true".equalsIgnoreCase(req.getOrDefault("primary", "true"))) {
            b.setPrimaryTrainer(t);
            batchRepo.save(b);
        }
        return batchDto(b);
    }

    // ─── TRAINERS CRUD ─────────────────────────────────────────────────────────
    @GetMapping("/trainers")
    public List<Map<String, Object>> listTrainers() {
        List<Trainer> list = trainerRepo.findAll();
        list.sort(Comparator.comparing(Trainer::getTrainerId));
        return list.stream().map(this::trainerDto).toList();
    }

    @PostMapping("/trainers")
    @Transactional
    public Map<String, Object> createTrainer(@RequestBody Map<String, String> req) {
        String fullName = require(req, "fullName");
        String email = require(req, "email").toLowerCase();
        String mobile = req.getOrDefault("mobileNumber", "").trim();
        String password = req.getOrDefault("password", "Trainer123!");
        String spec = req.getOrDefault("specialization", "Technical Training").trim();
        if (userRepo.existsByEmailIgnoreCase(email)) throw ApiException.conflict("Email already exists.");

        String id = idGen.nextId("Trainer", "trainerId", "TRN", 3);
        User u = new User();
        u.setUserId(id);
        u.setFullName(fullName);
        u.setEmail(email);
        u.setMobileNumber(mobile);
        u.setPasswordHash(passwordEncoder.encode(password));
        u.setRole(Role.TRAINER);
        u.setAccountStatus(AccountStatus.ACTIVE);
        u.setDemoData(false);
        userRepo.save(u);

        Trainer t = new Trainer();
        t.setTrainerId(id);
        t.setUser(u);
        t.setSpecialization(spec);
        t.setAccountStatus(AccountStatus.ACTIVE);
        trainerRepo.save(t);
        return trainerDto(t);
    }

    @PutMapping("/trainers/{id}")
    @Transactional
    public Map<String, Object> updateTrainer(@PathVariable String id, @RequestBody Map<String, String> req) {
        Trainer t = trainerRepo.findById(id).orElseThrow(() -> ApiException.notFound("Trainer not found."));
        User u = t.getUser();
        if (req.containsKey("fullName") && !req.get("fullName").isBlank()) u.setFullName(req.get("fullName").trim());
        if (req.containsKey("mobileNumber")) u.setMobileNumber(req.get("mobileNumber").trim());
        if (req.containsKey("specialization")) t.setSpecialization(req.get("specialization").trim());
        if (req.containsKey("accountStatus") && !req.get("accountStatus").isBlank()) {
            AccountStatus st = AccountStatus.valueOf(req.get("accountStatus").toUpperCase());
            t.setAccountStatus(st);
            u.setAccountStatus(st);
        }
        userRepo.save(u);
        trainerRepo.save(t);
        return trainerDto(t);
    }

    // ─── LEARNERS CRUD + TRANSFER ──────────────────────────────────────────────
    @GetMapping("/learners")
    public List<Map<String, Object>> listLearners(@RequestParam(required = false) String batchId,
                                                  @RequestParam(required = false) String search) {
        List<Learner> list = (batchId != null && !batchId.isBlank() && !"ALL".equalsIgnoreCase(batchId))
            ? learnerRepo.findByCurrentBatchBatchId(batchId)
            : learnerRepo.findAll();
        String q = search == null ? "" : search.trim().toLowerCase();
        list = new ArrayList<>(list);
        list.sort(Comparator.comparing(Learner::getLearnerId));
        return list.stream()
            .filter(l -> q.isEmpty() ||
                l.getLearnerId().toLowerCase().contains(q) ||
                l.getUser().getFullName().toLowerCase().contains(q) ||
                l.getUser().getEmail().toLowerCase().contains(q))
            .map(this::learnerDto)
            .toList();
    }

    @PostMapping("/learners")
    @Transactional
    public Map<String, Object> createLearner(@RequestBody Map<String, String> req) {
        String fullName = require(req, "fullName");
        String email = require(req, "email").toLowerCase();
        String mobile = req.getOrDefault("mobileNumber", "").trim();
        String password = req.getOrDefault("password", "Learner123!");
        String batchId = req.get("batchId");
        LocalDate joiningDate = req.containsKey("joiningDate") && !req.get("joiningDate").isBlank()
            ? LocalDate.parse(req.get("joiningDate")) : LocalDate.now();
        if (userRepo.existsByEmailIgnoreCase(email)) throw ApiException.conflict("Email already exists.");

        Batch batch = null;
        String course = req.getOrDefault("courseName", "").trim();
        if (batchId != null && !batchId.isBlank()) {
            batch = batchRepo.findById(batchId.trim()).orElseThrow(() -> ApiException.notFound("Batch not found."));
            if (course.isEmpty()) course = batch.getCourseName();
        }
        if (course.isEmpty()) course = "General AI Track";

        String id = idGen.nextId("Learner", "learnerId", "LRN", 3);
        User u = new User();
        u.setUserId(id);
        u.setFullName(fullName);
        u.setEmail(email);
        u.setMobileNumber(mobile);
        u.setPasswordHash(passwordEncoder.encode(password));
        u.setRole(Role.LEARNER);
        u.setAccountStatus(AccountStatus.ACTIVE);
        u.setDemoData(false);
        userRepo.save(u);

        Learner l = new Learner();
        l.setLearnerId(id);
        l.setUser(u);
        l.setCurrentBatch(batch);
        l.setCourseName(course);
        l.setJoiningDate(joiningDate);
        l.setAccountStatus(AccountStatus.ACTIVE);
        learnerRepo.save(l);

        if (batch != null) {
            LearnerBatch lb = new LearnerBatch();
            lb.setLearner(l);
            lb.setBatch(batch);
            lb.setAssignedDate(joiningDate);
            lb.setActive(true);
            lb.setAssignedBy(currentUser.requireUser().getUserId());
            lb.setNotes("Initial batch assignment");
            learnerBatchRepo.save(lb);
        }
        return learnerDto(l);
    }

    @PutMapping("/learners/{id}")
    @Transactional
    public Map<String, Object> updateLearner(@PathVariable String id, @RequestBody Map<String, String> req) {
        Learner l = learnerRepo.findById(id).orElseThrow(() -> ApiException.notFound("Learner not found."));
        User u = l.getUser();
        if (req.containsKey("fullName") && !req.get("fullName").isBlank()) u.setFullName(req.get("fullName").trim());
        if (req.containsKey("mobileNumber")) u.setMobileNumber(req.get("mobileNumber").trim());
        if (req.containsKey("courseName") && !req.get("courseName").isBlank()) l.setCourseName(req.get("courseName").trim());
        if (req.containsKey("accountStatus") && !req.get("accountStatus").isBlank()) {
            AccountStatus st = AccountStatus.valueOf(req.get("accountStatus").toUpperCase());
            l.setAccountStatus(st);
            u.setAccountStatus(st);
        }
        userRepo.save(u);
        learnerRepo.save(l);
        return learnerDto(l);
    }

    @PostMapping("/learners/{id}/transfer")
    @Transactional
    public Map<String, Object> transferLearner(@PathVariable String id, @RequestBody Map<String, String> req) {
        Learner l = learnerRepo.findById(id).orElseThrow(() -> ApiException.notFound("Learner not found."));
        String targetBatchId = require(req, "batchId");
        Batch target = batchRepo.findById(targetBatchId).orElseThrow(() -> ApiException.notFound("Batch not found."));
        String notes = req.getOrDefault("notes", "Batch transfer by Admin");

        // Deactivate previous active assignment while preserving historical row
        learnerBatchRepo.findByLearnerLearnerIdAndActiveTrue(id).ifPresent(prev -> {
            prev.setActive(false);
            prev.setEndDate(LocalDate.now());
            learnerBatchRepo.save(prev);
        });

        LearnerBatch next = new LearnerBatch();
        next.setLearner(l);
        next.setBatch(target);
        next.setAssignedDate(LocalDate.now());
        next.setActive(true);
        next.setAssignedBy(currentUser.requireUser().getUserId());
        next.setNotes(notes);
        learnerBatchRepo.save(next);

        l.setCurrentBatch(target);
        l.setCourseName(target.getCourseName());
        learnerRepo.save(l);
        return learnerDto(l);
    }

    @GetMapping("/learners/{id}/batch-history")
    public List<Map<String, Object>> learnerBatchHistory(@PathVariable String id) {
        return learnerBatchRepo.findByLearnerLearnerIdOrderByAssignedDateDesc(id).stream().map(lb -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("batchId", lb.getBatch().getBatchId());
            m.put("batchName", lb.getBatch().getBatchName());
            m.put("courseName", lb.getBatch().getCourseName());
            m.put("assignedDate", lb.getAssignedDate().toString());
            m.put("endDate", lb.getEndDate() != null ? lb.getEndDate().toString() : null);
            m.put("active", lb.isActive());
            m.put("notes", lb.getNotes());
            return m;
        }).toList();
    }

    // ─── ATTENDANCE ────────────────────────────────────────────────────────────
    @GetMapping("/attendance/sheet")
    public Map<String, Object> attendanceSheet(@RequestParam String batchId, @RequestParam String date) {
        return attendanceService.getMarkingSheet(batchId, LocalDate.parse(date));
    }

    @GetMapping("/attendance")
    public List<Map<String, Object>> listAttendance(@RequestParam(required = false) String batchId,
                                                    @RequestParam(required = false) String date,
                                                    @RequestParam(required = false) String learnerId,
                                                    @RequestParam(required = false) String status) {
        List<Attendance> list;
        if (learnerId != null && !learnerId.isBlank()) {
            list = attendanceRepo.findByLearnerLearnerIdOrderByAttendanceDateDesc(learnerId);
        } else if (batchId != null && !batchId.isBlank() && !"ALL".equalsIgnoreCase(batchId) && date != null && !date.isBlank()) {
            list = attendanceRepo.findByBatchBatchIdAndAttendanceDateOrderByLearnerLearnerIdAsc(batchId, LocalDate.parse(date));
        } else if (batchId != null && !batchId.isBlank() && !"ALL".equalsIgnoreCase(batchId)) {
            list = attendanceRepo.findByBatchBatchIdOrderByAttendanceDateDescLearnerLearnerIdAsc(batchId);
        } else if (date != null && !date.isBlank()) {
            list = attendanceRepo.findByAttendanceDate(LocalDate.parse(date));
        } else {
            list = attendanceRepo.findAll();
            list.sort(Comparator.comparing(Attendance::getAttendanceDate).reversed()
                .thenComparing(a -> a.getBatch().getBatchId())
                .thenComparing(a -> a.getLearner().getLearnerId()));
        }
        return list.stream()
            .filter(a -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status) ||
                a.getStatus().name().equalsIgnoreCase(status))
            .filter(a -> batchId == null || batchId.isBlank() || "ALL".equalsIgnoreCase(batchId) ||
                a.getBatch().getBatchId().equalsIgnoreCase(batchId))
            .map(attendanceService::toDto)
            .toList();
    }

    @PostMapping("/attendance/mark")
    @SuppressWarnings("unchecked")
    public Map<String, Object> markAttendance(@RequestBody Map<String, Object> req) {
        String batchId = String.valueOf(req.get("batchId"));
        LocalDate date = LocalDate.parse(String.valueOf(req.get("date")));
        List<Map<String, String>> entries = (List<Map<String, String>>) req.get("entries");
        return attendanceService.submitBatchAttendance(batchId, date, entries, currentUser.requireUser(), null);
    }

    @PutMapping("/attendance/{attendanceId}")
    public Map<String, Object> correctAttendance(@PathVariable String attendanceId, @RequestBody Map<String, String> req) {
        AttendanceStatus status = AttendanceStatus.fromLabel(require(req, "status"));
        String remarks = req.getOrDefault("remarks", "");
        String reason = require(req, "reason");
        return attendanceService.correctAttendance(attendanceId, status, remarks, reason, currentUser.requireUser(), true);
    }

    @GetMapping("/attendance/audit-logs")
    public List<Map<String, Object>> auditLogs(@RequestParam(required = false) String batchId,
                                               @RequestParam(required = false) String attendanceId) {
        return attendanceService.getAuditLogs(batchId, attendanceId);
    }

    // ─── LEAVES ────────────────────────────────────────────────────────────────
    @GetMapping("/leaves")
    public List<Map<String, Object>> listLeaves(@RequestParam(required = false) String status,
                                                @RequestParam(required = false) String batchId) {
        return leaveRepo.findAllByOrderBySubmissionDateDescLeaveApplicationIdDesc().stream()
            .filter(l -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status) ||
                l.getLeaveStatus().name().equalsIgnoreCase(status))
            .filter(l -> batchId == null || batchId.isBlank() || "ALL".equalsIgnoreCase(batchId) ||
                l.getBatch().getBatchId().equalsIgnoreCase(batchId))
            .map(leaveService::toDto)
            .toList();
    }

    @PutMapping("/leaves/{id}/review")
    public Map<String, Object> reviewLeave(@PathVariable String id, @RequestBody Map<String, String> req) {
        LeaveStatus decision = LeaveStatus.fromLabel(require(req, "decision"));
        String remarks = req.getOrDefault("remarks", "");
        return leaveService.reviewLeave(id, decision, remarks, currentUser.requireUser(), null);
    }

    @GetMapping("/trainer-leaves")
    public List<Map<String, Object>> listTrainerLeaves(@RequestParam(required = false) String status) {
        return trainerLeaveService.listAll(status);
    }

    @PutMapping("/trainer-leaves/{id}/review")
    public Map<String, Object> reviewTrainerLeave(@PathVariable String id, @RequestBody Map<String, String> req) {
        LeaveStatus decision = LeaveStatus.fromLabel(require(req, "decision"));
        String remarks = req.getOrDefault("remarks", "");
        return trainerLeaveService.review(id, decision, remarks, currentUser.requireUser());
    }

    // ─── HOLIDAYS CRUD ─────────────────────────────────────────────────────────
    @PostMapping("/holidays")
    @Transactional
    public Map<String, Object> createHoliday(@RequestBody Map<String, String> req) {
        LocalDate date = LocalDate.parse(require(req, "holidayDate"));
        String name = require(req, "holidayName");
        String scope = req.getOrDefault("applicableTo", "All Batches").trim();
        if (holidayRepo.existsByHolidayDateAndApplicableTo(date, scope)) {
            throw ApiException.conflict("Holiday already exists for " + date + " (" + scope + ").");
        }
        Holiday h = new Holiday();
        h.setHolidayId(idGen.nextId("Holiday", "holidayId", "HOL", 3));
        h.setHolidayDate(date);
        h.setHolidayName(name);
        h.setApplicableTo(scope);
        h.setDescription(req.getOrDefault("description", "Non-working day").trim());
        holidayRepo.save(h);
        return Map.of(
            "holidayId", h.getHolidayId(),
            "holidayDate", h.getHolidayDate().toString(),
            "holidayName", h.getHolidayName(),
            "applicableTo", h.getApplicableTo(),
            "description", h.getDescription()
        );
    }

    @DeleteMapping("/holidays/{id}")
    @Transactional
    public Map<String, Object> deleteHoliday(@PathVariable String id) {
        if (!holidayRepo.existsById(id)) throw ApiException.notFound("Holiday not found.");
        holidayRepo.deleteById(id);
        return Map.of("deleted", id);
    }

    // ─── REPORTS & EXPORTS ─────────────────────────────────────────────────────
    @GetMapping("/reports/daily")
    public Map<String, Object> dailyReport(@RequestParam String date, @RequestParam(required = false) String batchId) {
        return reportService.getDailyReport(LocalDate.parse(date), batchId, null);
    }

    @GetMapping("/reports/monthly")
    public Map<String, Object> monthlyReport(@RequestParam int year, @RequestParam int month, @RequestParam(required = false) String batchId) {
        return reportService.getMonthlyReport(year, month, batchId, null);
    }

    @GetMapping("/reports/learner/{learnerId}")
    public Map<String, Object> learnerReport(@PathVariable String learnerId) {
        return reportService.getIndividualLearnerReport(learnerId);
    }

    @GetMapping("/reports/daily/export")
    public ResponseEntity<byte[]> exportDaily(@RequestParam String date, @RequestParam(required = false) String batchId) {
        String csv = reportService.buildDailyCsv(reportService.getDailyReport(LocalDate.parse(date), batchId, null));
        return csvResponse(csv, "calibo-pulse-daily-" + date + ".csv");
    }

    @GetMapping("/reports/monthly/export")
    public ResponseEntity<byte[]> exportMonthly(@RequestParam int year, @RequestParam int month, @RequestParam(required = false) String batchId) {
        String csv = reportService.buildMonthlyCsv(reportService.getMonthlyReport(year, month, batchId, null));
        return csvResponse(csv, String.format("calibo-pulse-monthly-%d-%02d.csv", year, month));
    }

    @GetMapping("/reports/learner/{learnerId}/export")
    public ResponseEntity<byte[]> exportLearner(@PathVariable String learnerId) {
        String csv = reportService.buildLearnerCsv(reportService.getIndividualLearnerReport(learnerId));
        return csvResponse(csv, "calibo-pulse-learner-" + learnerId + ".csv");
    }

    // ─── SETTINGS & AUTOMATION TRIGGERS ────────────────────────────────────────
    @GetMapping("/settings")
    public List<Map<String, Object>> getSettings() {
        return settingsService.getAll();
    }

    @PutMapping("/settings")
    public List<Map<String, Object>> updateSettings(@RequestBody Map<String, String> updates) {
        return settingsService.updateSettings(updates, currentUser.requireUser().getUserId());
    }

    @PostMapping("/jobs/send-reminders")
    public Map<String, Object> triggerReminders(@RequestParam(required = false) String date) {
        LocalDate d = (date != null && !date.isBlank()) ? LocalDate.parse(date) : LocalDate.now();
        int sent = scheduler.runTrainerReminderCheck(d);
        return Map.of("date", d.toString(), "remindersSent", sent);
    }

    @PostMapping("/jobs/run-risk-scan")
    public Map<String, Object> triggerRiskScan(@RequestParam(required = false) String date) {
        LocalDate d = (date != null && !date.isBlank()) ? LocalDate.parse(date) : LocalDate.now();
        int sent = scheduler.runRiskAlertScan(d);
        return Map.of("date", d.toString(), "alertsSent", sent);
    }

    @GetMapping("/notifications/all")
    public List<Map<String, Object>> allNotifications() {
        return notifRepo.findTop20ByOrderByCreatedAtDesc().stream().map(notificationService::toDto).toList();
    }

    // ─── HELPERS ───────────────────────────────────────────────────────────────
    private void ensureTrainerBatch(Trainer t, Batch b) {
        Optional<TrainerBatch> existing = trainerBatchRepo.findByTrainerTrainerIdAndBatchBatchId(t.getTrainerId(), b.getBatchId());
        if (existing.isPresent()) {
            TrainerBatch tb = existing.get();
            if (!tb.isActive()) {
                tb.setActive(true);
                trainerBatchRepo.save(tb);
            }
        } else {
            TrainerBatch tb = new TrainerBatch();
            tb.setTrainer(t);
            tb.setBatch(b);
            tb.setAssignedDate(LocalDate.now());
            tb.setActive(true);
            trainerBatchRepo.save(tb);
        }
    }

    private Map<String, Object> batchDto(Batch b) {
        List<Attendance> att = attendanceRepo.findByBatchBatchIdOrderByAttendanceDateDescLearnerLearnerIdAsc(b.getBatchId());
        AttendanceCalculationService.Stats s = calcService.calculate(att);
        long count = learnerRepo.countByCurrentBatchBatchIdAndAccountStatus(b.getBatchId(), AccountStatus.ACTIVE);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("batchId", b.getBatchId());
        m.put("batchName", b.getBatchName());
        m.put("courseName", b.getCourseName());
        m.put("startDate", b.getStartDate().toString());
        m.put("endDate", b.getEndDate().toString());
        m.put("batchStatus", b.getBatchStatus().name());
        m.put("primaryTrainerId", b.getPrimaryTrainer() != null ? b.getPrimaryTrainer().getTrainerId() : null);
        m.put("primaryTrainerName", b.getPrimaryTrainer() != null ? b.getPrimaryTrainer().getUser().getFullName() : "Unassigned");
        m.put("learnerCount", count);
        m.put("attendancePercentage", s.attendancePercentage);
        return m;
    }

    private Map<String, Object> trainerDto(Trainer t) {
        List<TrainerBatch> assignments = trainerBatchRepo.findByTrainerTrainerIdAndActiveTrue(t.getTrainerId());
        List<Map<String, String>> batches = assignments.stream()
            .map(tb -> Map.of("batchId", tb.getBatch().getBatchId(), "batchName", tb.getBatch().getBatchName()))
            .toList();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("trainerId", t.getTrainerId());
        m.put("fullName", t.getUser().getFullName());
        m.put("email", t.getUser().getEmail());
        m.put("mobileNumber", t.getUser().getMobileNumber());
        m.put("specialization", t.getSpecialization());
        m.put("accountStatus", t.getAccountStatus().name());
        m.put("assignedBatches", batches);
        return m;
    }

    private Map<String, Object> learnerDto(Learner l) {
        List<Attendance> recs = attendanceRepo.findByLearnerLearnerIdOrderByAttendanceDateAsc(l.getLearnerId());
        AttendanceCalculationService.Stats s = calcService.calculate(recs);
        double threshold = settingsService.getDouble(SettingsService.KEY_MIN_ATTENDANCE_THRESHOLD, 75.0);
        RiskEngineService.RiskAssessment risk = riskEngine.assess(s, recs, threshold);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("learnerId", l.getLearnerId());
        m.put("fullName", l.getUser().getFullName());
        m.put("email", l.getUser().getEmail());
        m.put("mobileNumber", l.getUser().getMobileNumber());
        m.put("batchId", l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchId() : null);
        m.put("batchName", l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchName() : "Unassigned");
        m.put("courseName", l.getCourseName());
        m.put("joiningDate", l.getJoiningDate().toString());
        m.put("accountStatus", l.getAccountStatus().name());
        m.put("attendancePercentage", s.attendancePercentage);
        m.put("countableDays", s.countableDays);
        m.put("presentDays", s.presentDays);
        m.put("lateDays", s.lateDays);
        m.put("absentDays", s.absentDays);
        m.put("approvedLeaveDays", s.approvedLeaveDays);
        m.put("riskCategory", risk.riskCategory);
        m.put("riskColor", risk.color);
        return m;
    }

    private ResponseEntity<byte[]> csvResponse(String csv, String filename) {
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
            .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
            .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    private String require(Map<String, String> req, String key) {
        String v = req.get(key);
        if (v == null || v.trim().isEmpty()) {
            throw ApiException.badRequest("Field '" + key + "' is required.");
        }
        return v.trim();
    }
}
