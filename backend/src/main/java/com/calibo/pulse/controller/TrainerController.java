package com.calibo.pulse.controller;

import com.calibo.pulse.entity.*;
import com.calibo.pulse.entity.enums.*;
import com.calibo.pulse.exception.ApiException;
import com.calibo.pulse.repository.*;
import com.calibo.pulse.service.*;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/trainer")
public class TrainerController {

    private final CurrentUserService currentUser;
    private final TrainerBatchRepository trainerBatchRepo;
    private final LearnerRepository learnerRepo;
    private final AttendanceRepository attendanceRepo;
    private final LeaveApplicationRepository leaveRepo;
    private final AttendanceCalculationService calcService;
    private final RiskEngineService riskEngine;
    private final AttendanceService attendanceService;
    private final LeaveService leaveService;
    private final ReportService reportService;
    private final SettingsService settingsService;
    private final TrainerLeaveService trainerLeaveService;

    public TrainerController(CurrentUserService currentUser,
                             TrainerBatchRepository trainerBatchRepo,
                             LearnerRepository learnerRepo,
                             AttendanceRepository attendanceRepo,
                             LeaveApplicationRepository leaveRepo,
                             AttendanceCalculationService calcService,
                             RiskEngineService riskEngine,
                             AttendanceService attendanceService,
                             LeaveService leaveService,
                             ReportService reportService,
                             SettingsService settingsService,
                             TrainerLeaveService trainerLeaveService) {
        this.currentUser = currentUser;
        this.trainerBatchRepo = trainerBatchRepo;
        this.learnerRepo = learnerRepo;
        this.attendanceRepo = attendanceRepo;
        this.leaveRepo = leaveRepo;
        this.calcService = calcService;
        this.riskEngine = riskEngine;
        this.attendanceService = attendanceService;
        this.leaveService = leaveService;
        this.reportService = reportService;
        this.settingsService = settingsService;
        this.trainerLeaveService = trainerLeaveService;
    }

    private List<String> assignedBatchIds(Trainer trainer) {
        return trainerBatchRepo.findByTrainerTrainerIdAndActiveTrue(trainer.getTrainerId())
            .stream().map(tb -> tb.getBatch().getBatchId()).toList();
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(@RequestParam(required = false) String date) {
        Trainer t = currentUser.requireTrainer();
        List<String> batchIds = assignedBatchIds(t);
        LocalDate refDate = (date != null && !date.isBlank()) ? LocalDate.parse(date)
            : (batchIds.isEmpty() ? LocalDate.now()
                : Optional.ofNullable(attendanceRepo.findLatestAttendanceDateForBatches(batchIds)).orElse(LocalDate.now()));

        List<Attendance> todayAtt = batchIds.isEmpty() ? List.of()
            : attendanceRepo.findByBatchBatchIdInAndAttendanceDate(batchIds, refDate);
        List<Attendance> allAtt = batchIds.isEmpty() ? List.of()
            : attendanceRepo.findByBatchBatchIdInOrderByAttendanceDateDesc(batchIds);

        AttendanceCalculationService.Stats todayStats = calcService.calculate(todayAtt);
        AttendanceCalculationService.Stats overallStats = calcService.calculate(allAtt);
        long totalLearners = batchIds.stream()
            .mapToLong(bid -> learnerRepo.countByCurrentBatchBatchIdAndAccountStatus(bid, AccountStatus.ACTIVE))
            .sum();
        long pendingLeaves = batchIds.isEmpty() ? 0 : leaveRepo.countByBatchBatchIdInAndLeaveStatus(batchIds, LeaveStatus.PENDING);

        Map<String, Object> kpis = new LinkedHashMap<>();
        kpis.put("assignedBatches", batchIds.size());
        kpis.put("totalLearners", totalLearners);
        kpis.put("presentToday", todayStats.presentDays + todayStats.lateDays);
        kpis.put("lateToday", todayStats.lateDays);
        kpis.put("absentToday", todayStats.absentDays);
        kpis.put("approvedLeaveToday", todayStats.approvedLeaveDays);
        kpis.put("pendingLeaveRequests", pendingLeaves);
        kpis.put("overallAttendancePercentage", overallStats.attendancePercentage);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("trainerId", t.getTrainerId());
        out.put("trainerName", t.getUser().getFullName());
        out.put("referenceDate", refDate.toString());
        out.put("kpis", kpis);
        out.put("batches", batchIds.isEmpty() ? List.of() : reportService.getBatchHealth(batchIds));
        out.put("dailyTrend", batchIds.isEmpty() ? List.of() : reportService.getDailyTrend(batchIds));
        out.put("atRiskLearners", getAtRiskList(batchIds));
        out.put("pendingLeaves", batchIds.isEmpty() ? List.of()
            : leaveRepo.findByBatchBatchIdInAndLeaveStatus(batchIds, LeaveStatus.PENDING).stream().map(leaveService::toDto).toList());
        out.put("myLeaveSummary", trainerLeaveService.summaryForTrainer(t.getTrainerId()));
        out.put("myRecentLeaves", trainerLeaveService.listForTrainer(t.getTrainerId()).stream().limit(4).toList());
        out.put("leaveApprovalAllowed", !"ADMIN_ONLY".equalsIgnoreCase(
            settingsService.get(SettingsService.KEY_LEAVE_APPROVAL_AUTHORITY, "TRAINER_AND_ADMIN")));
        return out;
    }

    @GetMapping("/batches")
    public List<Map<String, Object>> myBatches() {
        Trainer t = currentUser.requireTrainer();
        List<String> batchIds = assignedBatchIds(t);
        if (batchIds.isEmpty()) return List.of();
        return reportService.getBatchHealth(batchIds);
    }

    @GetMapping("/batches/{batchId}/learners")
    public List<Map<String, Object>> batchLearners(@PathVariable String batchId) {
        Trainer t = currentUser.requireTrainer();
        currentUser.assertTrainerAssignedToBatch(t.getTrainerId(), batchId);
        double threshold = settingsService.getDouble(SettingsService.KEY_MIN_ATTENDANCE_THRESHOLD, 75.0);

        List<Learner> learners = learnerRepo.findByCurrentBatchBatchId(batchId);
        learners.sort(Comparator.comparing(Learner::getLearnerId));
        return learners.stream().map(l -> {
            List<Attendance> recs = attendanceRepo.findByLearnerLearnerIdOrderByAttendanceDateAsc(l.getLearnerId());
            AttendanceCalculationService.Stats s = calcService.calculate(recs);
            RiskEngineService.RiskAssessment risk = riskEngine.assess(s, recs, threshold);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("learnerId", l.getLearnerId());
            m.put("fullName", l.getUser().getFullName());
            m.put("email", l.getUser().getEmail());
            m.put("mobileNumber", l.getUser().getMobileNumber());
            m.put("courseName", l.getCourseName());
            m.put("accountStatus", l.getAccountStatus().name());
            m.putAll(s.toMap());
            m.put("riskCategory", risk.riskCategory);
            m.put("riskColor", risk.color);
            m.put("trend", risk.trend);
            m.put("classesToRecover", risk.classesToRecover);
            return m;
        }).toList();
    }

    @GetMapping("/attendance/sheet")
    public Map<String, Object> getSheet(@RequestParam String batchId, @RequestParam String date) {
        Trainer t = currentUser.requireTrainer();
        currentUser.assertTrainerAssignedToBatch(t.getTrainerId(), batchId);
        return attendanceService.getMarkingSheet(batchId, LocalDate.parse(date));
    }

    @PostMapping("/attendance/mark")
    @SuppressWarnings("unchecked")
    public Map<String, Object> markAttendance(@RequestBody Map<String, Object> req) {
        Trainer t = currentUser.requireTrainer();
        String batchId = String.valueOf(req.get("batchId"));
        currentUser.assertTrainerAssignedToBatch(t.getTrainerId(), batchId);
        LocalDate date = LocalDate.parse(String.valueOf(req.get("date")));
        List<Map<String, String>> entries = (List<Map<String, String>>) req.get("entries");
        return attendanceService.submitBatchAttendance(batchId, date, entries, t.getUser(), t);
    }

    @GetMapping("/attendance/history")
    public List<Map<String, Object>> history(@RequestParam(required = false) String batchId,
                                             @RequestParam(required = false) String date,
                                             @RequestParam(required = false) String search) {
        Trainer t = currentUser.requireTrainer();
        List<String> allowed = assignedBatchIds(t);
        if (batchId != null && !batchId.isBlank() && !"ALL".equalsIgnoreCase(batchId)) {
            currentUser.assertTrainerAssignedToBatch(t.getTrainerId(), batchId);
            allowed = List.of(batchId);
        }
        if (allowed.isEmpty()) return List.of();

        List<Attendance> recs = (date != null && !date.isBlank())
            ? attendanceRepo.findByBatchBatchIdInAndAttendanceDate(allowed, LocalDate.parse(date))
            : attendanceRepo.findByBatchBatchIdInOrderByAttendanceDateDesc(allowed);

        String q = search == null ? "" : search.trim().toLowerCase();
        return recs.stream()
            .filter(a -> q.isEmpty() ||
                a.getLearner().getUser().getFullName().toLowerCase().contains(q) ||
                a.getLearner().getLearnerId().toLowerCase().contains(q))
            .map(attendanceService::toDto)
            .toList();
    }

    @PutMapping("/attendance/{attendanceId}")
    public Map<String, Object> correctAttendance(@PathVariable String attendanceId, @RequestBody Map<String, String> req) {
        Trainer t = currentUser.requireTrainer();
        Attendance a = attendanceRepo.findById(attendanceId)
            .orElseThrow(() -> ApiException.notFound("Attendance record not found."));
        currentUser.assertTrainerAssignedToBatch(t.getTrainerId(), a.getBatch().getBatchId());

        AttendanceStatus status = AttendanceStatus.fromLabel(req.get("status"));
        String remarks = req.getOrDefault("remarks", "");
        String reason = req.get("reason");
        return attendanceService.correctAttendance(attendanceId, status, remarks, reason, t.getUser(), false);
    }

    @GetMapping("/attendance/audit-logs")
    public List<Map<String, Object>> auditLogs(@RequestParam String batchId) {
        Trainer t = currentUser.requireTrainer();
        currentUser.assertTrainerAssignedToBatch(t.getTrainerId(), batchId);
        return attendanceService.getAuditLogs(batchId, null);
    }

    @GetMapping("/leaves")
    public List<Map<String, Object>> leaves(@RequestParam(required = false) String status) {
        Trainer t = currentUser.requireTrainer();
        List<String> batchIds = assignedBatchIds(t);
        if (batchIds.isEmpty()) return List.of();
        return leaveRepo.findByBatchBatchIdInOrderBySubmissionDateDescLeaveApplicationIdDesc(batchIds).stream()
            .filter(l -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status) ||
                l.getLeaveStatus().name().equalsIgnoreCase(status))
            .map(leaveService::toDto)
            .toList();
    }

    @PutMapping("/leaves/{id}/review")
    public Map<String, Object> reviewLeave(@PathVariable String id, @RequestBody Map<String, String> req) {
        Trainer t = currentUser.requireTrainer();
        LeaveApplication app = leaveRepo.findById(id)
            .orElseThrow(() -> ApiException.notFound("Leave application not found."));
        currentUser.assertTrainerAssignedToBatch(t.getTrainerId(), app.getBatch().getBatchId());

        LeaveStatus decision = LeaveStatus.fromLabel(req.get("decision"));
        String remarks = req.getOrDefault("remarks", "");
        return leaveService.reviewLeave(id, decision, remarks, t.getUser(), t);
    }

    // ─── TRAINER SELF-LEAVE ────────────────────────────────────────────────────
    @GetMapping("/my-leaves")
    public Map<String, Object> myLeaves() {
        Trainer t = currentUser.requireTrainer();
        return Map.of(
            "summary", trainerLeaveService.summaryForTrainer(t.getTrainerId()),
            "items", trainerLeaveService.listForTrainer(t.getTrainerId())
        );
    }

    @PostMapping("/my-leaves")
    public Map<String, Object> applyMyLeave(@RequestBody Map<String, String> req) {
        Trainer t = currentUser.requireTrainer();
        return trainerLeaveService.apply(
            t,
            LeaveType.fromLabel(req.get("leaveType")),
            LocalDate.parse(req.get("fromDate")),
            LocalDate.parse(req.get("toDate")),
            req.get("reason")
        );
    }

    @PutMapping("/my-leaves/{id}/cancel")
    public Map<String, Object> cancelMyLeave(@PathVariable String id) {
        Trainer t = currentUser.requireTrainer();
        return trainerLeaveService.cancel(id, t);
    }

    @GetMapping("/at-risk")
    public List<Map<String, Object>> atRisk() {
        Trainer t = currentUser.requireTrainer();
        return getAtRiskList(assignedBatchIds(t));
    }

    @GetMapping("/reports/daily")
    public Map<String, Object> dailyReport(@RequestParam String date, @RequestParam(required = false) String batchId) {
        Trainer t = currentUser.requireTrainer();
        return reportService.getDailyReport(LocalDate.parse(date), batchId, assignedBatchIds(t));
    }

    @GetMapping("/reports/monthly")
    public Map<String, Object> monthlyReport(@RequestParam int year, @RequestParam int month, @RequestParam(required = false) String batchId) {
        Trainer t = currentUser.requireTrainer();
        return reportService.getMonthlyReport(year, month, batchId, assignedBatchIds(t));
    }

    @GetMapping("/reports/monthly/export")
    public ResponseEntity<byte[]> exportMonthly(@RequestParam int year, @RequestParam int month, @RequestParam(required = false) String batchId) {
        Trainer t = currentUser.requireTrainer();
        String csv = reportService.buildMonthlyCsv(reportService.getMonthlyReport(year, month, batchId, assignedBatchIds(t)));
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, String.format("attachment; filename=\"calibo-pulse-batch-%d-%02d.csv\"", year, month))
            .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
            .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    private List<Map<String, Object>> getAtRiskList(List<String> batchIds) {
        if (batchIds.isEmpty()) return List.of();
        double threshold = settingsService.getDouble(SettingsService.KEY_MIN_ATTENDANCE_THRESHOLD, 75.0);
        List<Map<String, Object>> list = new ArrayList<>();
        for (String bid : batchIds) {
            for (Learner l : learnerRepo.findByCurrentBatchBatchIdAndAccountStatus(bid, AccountStatus.ACTIVE)) {
                List<Attendance> recs = attendanceRepo.findByLearnerLearnerIdOrderByAttendanceDateAsc(l.getLearnerId());
                AttendanceCalculationService.Stats stats = calcService.calculate(recs);
                if (stats.countableDays == 0) continue;
                RiskEngineService.RiskAssessment risk = riskEngine.assess(stats, recs, threshold);
                if (!"Safe".equals(risk.riskCategory)) {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("learnerId", l.getLearnerId());
                    m.put("learnerName", l.getUser().getFullName());
                    m.put("email", l.getUser().getEmail());
                    m.put("batchId", bid);
                    m.put("batchName", l.getCurrentBatch().getBatchName());
                    m.putAll(risk.toMap());
                    list.add(m);
                }
            }
        }
        list.sort(Comparator.comparingDouble(m -> ((Number) m.get("currentPercentage")).doubleValue()));
        return list;
    }
}
