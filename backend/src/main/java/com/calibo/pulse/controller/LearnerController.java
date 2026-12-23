package com.calibo.pulse.controller;

import com.calibo.pulse.entity.Attendance;
import com.calibo.pulse.entity.Holiday;
import com.calibo.pulse.entity.Learner;
import com.calibo.pulse.entity.enums.LeaveStatus;
import com.calibo.pulse.entity.enums.LeaveType;
import com.calibo.pulse.exception.ApiException;
import com.calibo.pulse.repository.AttendanceRepository;
import com.calibo.pulse.repository.HolidayRepository;
import com.calibo.pulse.repository.LeaveApplicationRepository;
import com.calibo.pulse.service.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

@RestController
@RequestMapping("/api/learner")
public class LearnerController {

    private final CurrentUserService currentUser;
    private final AttendanceRepository attendanceRepo;
    private final LeaveApplicationRepository leaveRepo;
    private final HolidayRepository holidayRepo;
    private final AttendanceCalculationService calcService;
    private final RiskEngineService riskEngine;
    private final LeaveService leaveService;
    private final ReportService reportService;
    private final NotificationService notificationService;
    private final SettingsService settingsService;
    private final String uploadDir;

    public LearnerController(CurrentUserService currentUser,
                             AttendanceRepository attendanceRepo,
                             LeaveApplicationRepository leaveRepo,
                             HolidayRepository holidayRepo,
                             AttendanceCalculationService calcService,
                             RiskEngineService riskEngine,
                             LeaveService leaveService,
                             ReportService reportService,
                             NotificationService notificationService,
                             SettingsService settingsService,
                             @Value("${app.uploads.dir:./uploads}") String uploadDir) {
        this.currentUser = currentUser;
        this.attendanceRepo = attendanceRepo;
        this.leaveRepo = leaveRepo;
        this.holidayRepo = holidayRepo;
        this.calcService = calcService;
        this.riskEngine = riskEngine;
        this.leaveService = leaveService;
        this.reportService = reportService;
        this.notificationService = notificationService;
        this.settingsService = settingsService;
        this.uploadDir = uploadDir;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        Learner l = currentUser.requireLearner();
        double threshold = settingsService.getDouble(SettingsService.KEY_MIN_ATTENDANCE_THRESHOLD, 75.0);

        List<Attendance> recsAsc = attendanceRepo.findByLearnerLearnerIdOrderByAttendanceDateAsc(l.getLearnerId());
        AttendanceCalculationService.Stats stats = calcService.calculate(recsAsc);
        RiskEngineService.RiskAssessment risk = riskEngine.assess(stats, recsAsc, threshold);

        var allLeaves = leaveRepo.findByLearnerLearnerIdOrderBySubmissionDateDescLeaveApplicationIdDesc(l.getLearnerId());
        long pendingLeaves = allLeaves.stream().filter(lv -> lv.getLeaveStatus() == LeaveStatus.PENDING).count();
        long approvedLeaves = allLeaves.stream().filter(lv -> lv.getLeaveStatus() == LeaveStatus.APPROVED).count();
        long rejectedLeaves = allLeaves.stream().filter(lv -> lv.getLeaveStatus() == LeaveStatus.REJECTED).count();
        long cancelledLeaves = allLeaves.stream().filter(lv -> lv.getLeaveStatus() == LeaveStatus.CANCELLED).count();

        Map<String, Long> leaveSummary = new LinkedHashMap<>();
        leaveSummary.put("pending", pendingLeaves);
        leaveSummary.put("approved", approvedLeaves);
        leaveSummary.put("rejected", rejectedLeaves);
        leaveSummary.put("cancelled", cancelledLeaves);
        leaveSummary.put("total", (long) allLeaves.size());

        List<Map<String, Object>> recentLeaves = allLeaves.stream().limit(5).map(leaveService::toDto).toList();
        List<Map<String, Object>> recentNotifications = notificationService.getForUser(l.getUser().getUserId())
            .stream().limit(5).toList();
        long unreadNotifications = notificationService.getUnreadCount(l.getUser().getUserId());

        List<Map<String, Object>> recent = new ArrayList<>();
        for (int i = recsAsc.size() - 1; i >= 0 && recent.size() < 7; i--) {
            Attendance a = recsAsc.get(i);
            recent.add(attendanceMap(a));
        }

        Map<String, Object> streak = computeStreak(recsAsc);
        List<Map<String, Object>> attendanceTrend = computeRunningTrend(recsAsc);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("learnerId", l.getLearnerId());
        out.put("learnerName", l.getUser().getFullName());
        out.put("email", l.getUser().getEmail());
        out.put("batchId", l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchId() : null);
        out.put("batchName", l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchName() : "Unassigned");
        out.put("courseName", l.getCourseName());
        out.put("joiningDate", l.getJoiningDate().toString());
        out.put("summary", stats.toMap());
        out.put("streak", streak);
        out.put("attendanceTrend", attendanceTrend);
        out.put("pendingLeaveRequests", pendingLeaves);
        out.put("leaveSummary", leaveSummary);
        out.put("recentLeaves", recentLeaves);
        out.put("recentNotifications", recentNotifications);
        out.put("unreadNotifications", unreadNotifications);
        out.put("riskAssessment", risk.toMap());
        out.put("recentAttendance", recent);
        return out;
    }

    private List<Map<String, Object>> computeRunningTrend(List<Attendance> recsAsc) {
        List<Map<String, Object>> points = new ArrayList<>();
        long attended = 0;
        long countable = 0;
        for (Attendance a : recsAsc) {
            if (a.getStatus() == com.calibo.pulse.entity.enums.AttendanceStatus.PRESENT
                    || a.getStatus() == com.calibo.pulse.entity.enums.AttendanceStatus.LATE) {
                attended++;
                countable++;
            } else if (a.getStatus() == com.calibo.pulse.entity.enums.AttendanceStatus.ABSENT) {
                countable++;
            } else {
                continue; // skip ON_LEAVE / PENDING from denominator
            }
            double pct = calcService.computePercentage(attended, countable);
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("date", a.getAttendanceDate().toString());
            p.put("status", a.getStatus().getLabel());
            p.put("percentage", pct);
            points.add(p);
        }
        return points;
    }

    private Map<String, Object> computeStreak(List<Attendance> recsAsc) {
        int current = 0;
        int best = 0;
        int running = 0;
        for (Attendance a : recsAsc) {
            switch (a.getStatus()) {
                case PRESENT, LATE -> {
                    running++;
                    if (running > best) best = running;
                }
                case ABSENT -> running = 0;
                // ON_LEAVE and PENDING do not break or increment the streak
                default -> {}
            }
        }
        current = running;
        String label = current >= 7 ? "On fire!"
            : current >= 4 ? "Strong streak"
            : current >= 1 ? "Keep going"
            : "Start a new streak";

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("currentStreak", current);
        m.put("bestStreak", best);
        m.put("label", label);
        return m;
    }

    @GetMapping("/attendance")
    public Map<String, Object> myAttendance() {
        Learner l = currentUser.requireLearner();
        List<Attendance> recs = attendanceRepo.findByLearnerLearnerIdOrderByAttendanceDateDesc(l.getLearnerId());
        AttendanceCalculationService.Stats stats = calcService.calculate(recs);
        return Map.of(
            "summary", stats.toMap(),
            "records", recs.stream().map(this::attendanceMap).toList()
        );
    }

    @GetMapping("/calendar")
    public Map<String, Object> calendar(@RequestParam int year, @RequestParam int month) {
        Learner l = currentUser.requireLearner();
        YearMonth ym = YearMonth.of(year, month);
        LocalDate from = ym.atDay(1);
        LocalDate to = ym.atEndOfMonth();

        List<Attendance> recs = attendanceRepo
            .findByLearnerLearnerIdAndAttendanceDateBetweenOrderByAttendanceDateAsc(l.getLearnerId(), from, to);
        Map<LocalDate, Attendance> byDate = new HashMap<>();
        for (Attendance a : recs) byDate.put(a.getAttendanceDate(), a);

        String batchId = l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchId() : null;
        Map<LocalDate, Holiday> holidays = new HashMap<>();
        for (Holiday h : holidayRepo.findByHolidayDateBetweenOrderByHolidayDateAsc(from, to)) {
            if ("All Batches".equalsIgnoreCase(h.getApplicableTo()) || (batchId != null && batchId.equalsIgnoreCase(h.getApplicableTo()))) {
                holidays.put(h.getHolidayDate(), h);
            }
        }

        List<Map<String, Object>> days = new ArrayList<>();
        LocalDate d = from;
        while (!d.isAfter(to)) {
            Map<String, Object> dm = new LinkedHashMap<>();
            dm.put("date", d.toString());
            dm.put("dayOfMonth", d.getDayOfMonth());
            dm.put("dayOfWeek", d.getDayOfWeek().name());

            Holiday h = holidays.get(d);
            Attendance a = byDate.get(d);
            boolean weekend = d.getDayOfWeek().getValue() >= 6;

            if (h != null) {
                dm.put("type", "HOLIDAY");
                dm.put("label", h.getHolidayName());
                dm.put("remarks", h.getDescription());
            } else if (a != null) {
                dm.put("type", a.getStatus().name());
                dm.put("label", a.getStatus().getLabel());
                dm.put("remarks", a.getRemarks() != null ? a.getRemarks() : "");
                dm.put("leaveApplicationId", a.getLeaveApplication() != null ? a.getLeaveApplication().getLeaveApplicationId() : null);
            } else if (weekend) {
                dm.put("type", "WEEKEND");
                dm.put("label", "Non-working day");
                dm.put("remarks", "");
            } else {
                dm.put("type", "UNMARKED");
                dm.put("label", "Not yet marked");
                dm.put("remarks", "");
            }
            days.add(dm);
            d = d.plusDays(1);
        }

        return Map.of(
            "year", year,
            "month", month,
            "monthLabel", ym.getMonth().name() + " " + year,
            "days", days
        );
    }

    @GetMapping("/insights")
    public Map<String, Object> insights() {
        Learner l = currentUser.requireLearner();
        double threshold = settingsService.getDouble(SettingsService.KEY_MIN_ATTENDANCE_THRESHOLD, 75.0);
        List<Attendance> recs = attendanceRepo.findByLearnerLearnerIdOrderByAttendanceDateAsc(l.getLearnerId());
        AttendanceCalculationService.Stats stats = calcService.calculate(recs);
        RiskEngineService.RiskAssessment risk = riskEngine.assess(stats, recs, threshold);

        // Build simple what-if recovery table
        List<Map<String, Object>> projection = new ArrayList<>();
        long a = stats.attendedDays;
        long c = stats.countableDays;
        for (int next = 1; next <= 8; next++) {
            double pctAttend = calcService.computePercentage(a + next, c + next);
            double pctMiss = calcService.computePercentage(a, c + next);
            projection.add(Map.of(
                "classes", next,
                "ifAttendAll", pctAttend,
                "ifMissAll", pctMiss
            ));
        }

        return Map.of(
            "summary", stats.toMap(),
            "riskAssessment", risk.toMap(),
            "projection", projection
        );
    }

    @GetMapping("/leaves")
    public List<Map<String, Object>> myLeaves() {
        Learner l = currentUser.requireLearner();
        return leaveRepo.findByLearnerLearnerIdOrderBySubmissionDateDescLeaveApplicationIdDesc(l.getLearnerId())
            .stream().map(leaveService::toDto).toList();
    }

    @PostMapping(value = "/leaves", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> applyLeaveJson(@RequestBody Map<String, String> req) {
        Learner l = currentUser.requireLearner();
        return leaveService.applyForLeave(
            l,
            LeaveType.fromLabel(req.get("leaveType")),
            LocalDate.parse(req.get("fromDate")),
            LocalDate.parse(req.get("toDate")),
            req.get("reason"),
            null,
            null
        );
    }

    @PostMapping(value = "/leaves/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> applyLeaveWithFile(@RequestParam String leaveType,
                                                  @RequestParam String fromDate,
                                                  @RequestParam String toDate,
                                                  @RequestParam String reason,
                                                  @RequestParam(required = false) MultipartFile document) {
        Learner l = currentUser.requireLearner();
        String docName = null;
        String docPath = null;
        if (document != null && !document.isEmpty()) {
            try {
                Path dir = Paths.get(uploadDir).toAbsolutePath().normalize();
                Files.createDirectories(dir);
                String original = Paths.get(Objects.requireNonNull(document.getOriginalFilename())).getFileName().toString();
                String stored = l.getLearnerId() + "_" + System.currentTimeMillis() + "_" + original.replaceAll("[^a-zA-Z0-9._-]", "_");
                Path target = dir.resolve(stored);
                Files.copy(document.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
                docName = original;
                docPath = stored;
            } catch (IOException ex) {
                throw ApiException.badRequest("Could not store supporting document: " + ex.getMessage());
            }
        }
        return leaveService.applyForLeave(
            l,
            LeaveType.fromLabel(leaveType),
            LocalDate.parse(fromDate),
            LocalDate.parse(toDate),
            reason,
            docName,
            docPath
        );
    }

    @PutMapping("/leaves/{id}/cancel")
    public Map<String, Object> cancelLeave(@PathVariable String id) {
        Learner l = currentUser.requireLearner();
        return leaveService.cancelLeave(id, l);
    }

    @GetMapping("/report/export")
    public ResponseEntity<byte[]> exportMyReport() {
        Learner l = currentUser.requireLearner();
        String csv = reportService.buildLearnerCsv(reportService.getIndividualLearnerReport(l.getLearnerId()));
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"calibo-pulse-my-attendance.csv\"")
            .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
            .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    private Map<String, Object> attendanceMap(Attendance a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("attendanceId", a.getAttendanceId());
        m.put("attendanceDate", a.getAttendanceDate().toString());
        m.put("batchId", a.getBatch().getBatchId());
        m.put("batchName", a.getBatch().getBatchName());
        m.put("courseName", a.getBatch().getCourseName());
        m.put("status", a.getStatus().name());
        m.put("statusLabel", a.getStatus().getLabel());
        m.put("remarks", a.getRemarks() != null ? a.getRemarks() : "");
        m.put("leaveApplicationId", a.getLeaveApplication() != null ? a.getLeaveApplication().getLeaveApplicationId() : null);
        return m;
    }
}
