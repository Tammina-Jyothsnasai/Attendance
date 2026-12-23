package com.calibo.pulse.service;

import com.calibo.pulse.entity.*;
import com.calibo.pulse.entity.enums.*;
import com.calibo.pulse.exception.ApiException;
import com.calibo.pulse.repository.*;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportService {

    private final BatchRepository batchRepo;
    private final LearnerRepository learnerRepo;
    private final AttendanceRepository attendanceRepo;
    private final AttendanceAuditLogRepository auditRepo;
    private final LeaveApplicationRepository leaveRepo;
    private final LeaveApprovalRepository approvalRepo;
    private final HolidayRepository holidayRepo;
    private final AttendanceCalculationService calcService;
    private final RiskEngineService riskEngine;
    private final SettingsService settingsService;

    public ReportService(BatchRepository batchRepo,
                         LearnerRepository learnerRepo,
                         AttendanceRepository attendanceRepo,
                         AttendanceAuditLogRepository auditRepo,
                         LeaveApplicationRepository leaveRepo,
                         LeaveApprovalRepository approvalRepo,
                         HolidayRepository holidayRepo,
                         AttendanceCalculationService calcService,
                         RiskEngineService riskEngine,
                         SettingsService settingsService) {
        this.batchRepo = batchRepo;
        this.learnerRepo = learnerRepo;
        this.attendanceRepo = attendanceRepo;
        this.auditRepo = auditRepo;
        this.leaveRepo = leaveRepo;
        this.approvalRepo = approvalRepo;
        this.holidayRepo = holidayRepo;
        this.calcService = calcService;
        this.riskEngine = riskEngine;
        this.settingsService = settingsService;
    }

    public Map<String, Object> getDailyReport(LocalDate date, String batchId, List<String> allowedBatchIds) {
        List<Attendance> records;
        if (batchId != null && !batchId.isBlank() && !"ALL".equalsIgnoreCase(batchId)) {
            if (allowedBatchIds != null && !allowedBatchIds.contains(batchId)) {
                throw ApiException.forbidden("Not authorized for batch " + batchId);
            }
            records = attendanceRepo.findByBatchBatchIdAndAttendanceDateOrderByLearnerLearnerIdAsc(batchId, date);
        } else if (allowedBatchIds != null) {
            records = attendanceRepo.findByBatchBatchIdInAndAttendanceDate(allowedBatchIds, date);
        } else {
            records = attendanceRepo.findByAttendanceDate(date);
        }

        records.sort(Comparator.comparing((Attendance a) -> a.getBatch().getBatchId())
            .thenComparing(a -> a.getLearner().getLearnerId()));

        AttendanceCalculationService.Stats stats = calcService.calculate(records);

        List<Map<String, Object>> rows = records.stream().map(a -> {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("attendanceId", a.getAttendanceId());
            r.put("learnerId", a.getLearner().getLearnerId());
            r.put("learnerName", a.getLearner().getUser().getFullName());
            r.put("batchId", a.getBatch().getBatchId());
            r.put("batchName", a.getBatch().getBatchName());
            r.put("courseName", a.getBatch().getCourseName());
            r.put("attendanceDate", a.getAttendanceDate().toString());
            r.put("status", a.getStatus().name());
            r.put("statusLabel", a.getStatus().getLabel());
            r.put("remarks", a.getRemarks() != null ? a.getRemarks() : "");
            return r;
        }).toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("date", date.toString());
        out.put("batchId", batchId == null || batchId.isBlank() ? "ALL" : batchId);
        out.put("isHoliday", calcService.isHoliday(date, "ALL".equalsIgnoreCase(batchId) ? null : batchId));
        out.put("summary", stats.toMap());
        out.put("totalLearners", records.size());
        out.put("records", rows);
        return out;
    }

    public Map<String, Object> getMonthlyReport(int year, int month, String batchId, List<String> allowedBatchIds) {
        YearMonth ym = YearMonth.of(year, month);
        LocalDate from = ym.atDay(1);
        LocalDate to = ym.atEndOfMonth();
        double threshold = settingsService.getDouble(SettingsService.KEY_MIN_ATTENDANCE_THRESHOLD, 75.0);

        List<Batch> targetBatches;
        if (batchId != null && !batchId.isBlank() && !"ALL".equalsIgnoreCase(batchId)) {
            if (allowedBatchIds != null && !allowedBatchIds.contains(batchId)) {
                throw ApiException.forbidden("Not authorized for batch " + batchId);
            }
            Batch b = batchRepo.findById(batchId)
                .orElseThrow(() -> ApiException.notFound("Batch not found: " + batchId));
            targetBatches = List.of(b);
        } else if (allowedBatchIds != null) {
            targetBatches = batchRepo.findAllById(allowedBatchIds);
        } else {
            targetBatches = batchRepo.findAll();
        }
        targetBatches = new ArrayList<>(targetBatches);
        targetBatches.sort(Comparator.comparing(Batch::getBatchId));

        List<Map<String, Object>> batchSummaries = new ArrayList<>();
        List<Map<String, Object>> learnerSummaries = new ArrayList<>();

        for (Batch b : targetBatches) {
            List<Attendance> batchAtt = attendanceRepo
                .findByBatchBatchIdAndAttendanceDateBetweenOrderByAttendanceDateAsc(b.getBatchId(), from, to);
            AttendanceCalculationService.Stats bStats = calcService.calculate(batchAtt);
            List<Learner> learners = learnerRepo.findByCurrentBatchBatchId(b.getBatchId());
            learners.sort(Comparator.comparing(Learner::getLearnerId));

            Map<String, Object> bMap = new LinkedHashMap<>();
            bMap.put("batchId", b.getBatchId());
            bMap.put("batchName", b.getBatchName());
            bMap.put("courseName", b.getCourseName());
            bMap.put("totalLearners", learners.size());
            bMap.putAll(bStats.toMap());
            batchSummaries.add(bMap);

            Map<String, List<Attendance>> byLearner = batchAtt.stream()
                .collect(Collectors.groupingBy(a -> a.getLearner().getLearnerId()));

            for (Learner l : learners) {
                List<Attendance> lRecs = byLearner.getOrDefault(l.getLearnerId(), List.of());
                AttendanceCalculationService.Stats lStats = calcService.calculate(lRecs);
                RiskEngineService.RiskAssessment risk = riskEngine.assess(lStats, lRecs, threshold);

                Map<String, Object> lm = new LinkedHashMap<>();
                lm.put("learnerId", l.getLearnerId());
                lm.put("learnerName", l.getUser().getFullName());
                lm.put("email", l.getUser().getEmail());
                lm.put("batchId", b.getBatchId());
                lm.put("batchName", b.getBatchName());
                lm.put("courseName", b.getCourseName());
                lm.putAll(lStats.toMap());
                lm.put("riskCategory", risk.riskCategory);
                lm.put("statusLabel", risk.statusLabel);
                lm.put("riskColor", risk.color);
                lm.put("classesToRecover", risk.classesToRecover);
                learnerSummaries.add(lm);
            }
        }

        // Rank learners within batch
        Map<String, List<Map<String, Object>>> perBatch = learnerSummaries.stream()
            .collect(Collectors.groupingBy(m -> (String) m.get("batchId")));
        perBatch.values().forEach(list -> {
            list.sort((x, y) -> Double.compare(
                ((Number) y.get("attendancePercentage")).doubleValue(),
                ((Number) x.get("attendancePercentage")).doubleValue()));
            int rank = 1;
            for (int i = 0; i < list.size(); i++) {
                if (i > 0 && Double.compare(
                    ((Number) list.get(i).get("attendancePercentage")).doubleValue(),
                    ((Number) list.get(i - 1).get("attendancePercentage")).doubleValue()) != 0) {
                    rank = i + 1;
                }
                list.get(i).put("batchRank", rank);
            }
        });

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("year", year);
        out.put("month", month);
        out.put("monthLabel", ym.getMonth().name() + " " + year);
        out.put("fromDate", from.toString());
        out.put("toDate", to.toString());
        out.put("batchSummaries", batchSummaries);
        out.put("learnerSummaries", learnerSummaries);
        return out;
    }

    public Map<String, Object> getIndividualLearnerReport(String learnerId) {
        Learner l = learnerRepo.findById(learnerId)
            .orElseThrow(() -> ApiException.notFound("Learner not found: " + learnerId));
        double threshold = settingsService.getDouble(SettingsService.KEY_MIN_ATTENDANCE_THRESHOLD, 75.0);

        List<Attendance> recs = attendanceRepo.findByLearnerLearnerIdOrderByAttendanceDateAsc(learnerId);
        AttendanceCalculationService.Stats stats = calcService.calculate(recs);
        RiskEngineService.RiskAssessment risk = riskEngine.assess(stats, recs, threshold);
        List<LeaveApplication> leaves = leaveRepo.findByLearnerLearnerIdOrderBySubmissionDateDescLeaveApplicationIdDesc(learnerId);

        List<Map<String, Object>> history = new ArrayList<>();
        for (int i = recs.size() - 1; i >= 0; i--) {
            Attendance a = recs.get(i);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("attendanceId", a.getAttendanceId());
            m.put("attendanceDate", a.getAttendanceDate().toString());
            m.put("batchId", a.getBatch().getBatchId());
            m.put("batchName", a.getBatch().getBatchName());
            m.put("status", a.getStatus().name());
            m.put("statusLabel", a.getStatus().getLabel());
            m.put("remarks", a.getRemarks() != null ? a.getRemarks() : "");
            m.put("leaveApplicationId", a.getLeaveApplication() != null ? a.getLeaveApplication().getLeaveApplicationId() : null);
            history.add(m);
        }

        List<Map<String, Object>> leaveHistory = leaves.stream().map(lv -> {
            Map<String, Object> lm = new LinkedHashMap<>();
            lm.put("leaveApplicationId", lv.getLeaveApplicationId());
            lm.put("leaveType", lv.getLeaveType().getLabel());
            lm.put("fromDate", lv.getFromDate().toString());
            lm.put("toDate", lv.getToDate().toString());
            lm.put("reason", lv.getReason());
            lm.put("leaveStatus", lv.getLeaveStatus().getLabel());
            lm.put("reviewerRemarks", lv.getReviewerRemarks());
            lm.put("submissionDate", lv.getSubmissionDate().toString());
            return lm;
        }).toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("learnerId", l.getLearnerId());
        out.put("learnerName", l.getUser().getFullName());
        out.put("email", l.getUser().getEmail());
        out.put("mobileNumber", l.getUser().getMobileNumber());
        out.put("batchId", l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchId() : null);
        out.put("batchName", l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchName() : "Unassigned");
        out.put("courseName", l.getCourseName());
        out.put("joiningDate", l.getJoiningDate().toString());
        out.put("accountStatus", l.getAccountStatus().name());
        out.put("summary", stats.toMap());
        out.put("riskAssessment", risk.toMap());
        out.put("attendanceHistory", history);
        out.put("leaveHistory", leaveHistory);
        return out;
    }

    public List<Map<String, Object>> getDailyTrend(List<String> batchIds) {
        List<Attendance> all = (batchIds == null)
            ? attendanceRepo.findAll()
            : attendanceRepo.findByBatchBatchIdInOrderByAttendanceDateDesc(batchIds);

        Map<LocalDate, List<Attendance>> byDate = all.stream()
            .collect(Collectors.groupingBy(Attendance::getAttendanceDate, TreeMap::new, Collectors.toList()));

        List<Map<String, Object>> trend = new ArrayList<>();
        byDate.forEach((date, list) -> {
            AttendanceCalculationService.Stats s = calcService.calculate(list);
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("date", date.toString());
            p.put("present", s.presentDays);
            p.put("late", s.lateDays);
            p.put("absent", s.absentDays);
            p.put("onLeave", s.approvedLeaveDays);
            p.put("pending", s.pendingDays);
            p.put("percentage", s.attendancePercentage);
            trend.add(p);
        });
        return trend;
    }

    public List<Map<String, Object>> getBatchHealth(List<String> allowedBatchIds) {
        List<Batch> batches = allowedBatchIds == null
            ? batchRepo.findAll()
            : batchRepo.findAllById(allowedBatchIds);
        batches = new ArrayList<>(batches);
        batches.sort(Comparator.comparing(Batch::getBatchId));

        double threshold = settingsService.getDouble(SettingsService.KEY_MIN_ATTENDANCE_THRESHOLD, 75.0);
        LocalDate latestDate = attendanceRepo.findLatestAttendanceDate();
        List<Map<String, Object>> result = new ArrayList<>();

        for (Batch b : batches) {
            List<Attendance> att = attendanceRepo.findByBatchBatchIdOrderByAttendanceDateDescLearnerLearnerIdAsc(b.getBatchId());
            AttendanceCalculationService.Stats s = calcService.calculate(att);
            List<Learner> learners = learnerRepo.findByCurrentBatchBatchIdAndAccountStatus(b.getBatchId(), AccountStatus.ACTIVE);

            int atRiskCount = 0;
            for (Learner l : learners) {
                List<Attendance> lRecs = att.stream()
                    .filter(a -> a.getLearner().getLearnerId().equals(l.getLearnerId()))
                    .toList();
                AttendanceCalculationService.Stats ls = calcService.calculate(lRecs);
                if (ls.countableDays > 0 && ls.attendancePercentage < threshold) {
                    atRiskCount++;
                }
            }

            boolean submittedLatest = latestDate != null && attendanceRepo.existsByBatchBatchIdAndAttendanceDate(b.getBatchId(), latestDate);
            String health = s.attendancePercentage >= 90 ? "Healthy"
                : s.attendancePercentage >= 80 ? "Good"
                : s.attendancePercentage >= threshold ? "Watch"
                : "Needs Attention";

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("batchId", b.getBatchId());
            m.put("batchName", b.getBatchName());
            m.put("courseName", b.getCourseName());
            m.put("batchStatus", b.getBatchStatus().name());
            m.put("trainerId", b.getPrimaryTrainer() != null ? b.getPrimaryTrainer().getTrainerId() : null);
            m.put("trainerName", b.getPrimaryTrainer() != null ? b.getPrimaryTrainer().getUser().getFullName() : "Unassigned");
            m.put("learnerCount", learners.size());
            m.put("presentDays", s.presentDays);
            m.put("lateDays", s.lateDays);
            m.put("absentDays", s.absentDays);
            m.put("approvedLeaveDays", s.approvedLeaveDays);
            m.put("attendancePercentage", s.attendancePercentage);
            m.put("atRiskLearners", atRiskCount);
            m.put("healthStatus", health);
            m.put("submittedForLatestDate", submittedLatest);
            m.put("latestDate", latestDate != null ? latestDate.toString() : null);
            result.add(m);
        }
        return result;
    }

    public List<Map<String, Object>> getActivityTimeline(List<String> allowedBatchIds) {
        List<Map<String, Object>> events = new ArrayList<>();

        List<AttendanceAuditLog> audits = auditRepo.findTop30ByOrderByModifiedAtDesc();
        for (AttendanceAuditLog log : audits) {
            if (allowedBatchIds != null && !allowedBatchIds.contains(log.getBatchId())) continue;
            Map<String, Object> e = new LinkedHashMap<>();
            e.put("type", "ATTENDANCE_CORRECTION");
            e.put("title", "Attendance corrected (" + log.getLearnerId() + ")");
            e.put("description", log.getPreviousStatus() + " → " + log.getNewStatus() + " on " + log.getAttendanceDate() + " — " + log.getChangeReason());
            e.put("actor", log.getModifiedByUser() != null ? log.getModifiedByUser().getFullName() : "System");
            e.put("batchId", log.getBatchId());
            e.put("timestamp", log.getModifiedAt().toString());
            events.add(e);
        }

        List<LeaveApproval> approvals = approvalRepo.findTop20ByOrderByDecidedAtDesc();
        for (LeaveApproval ap : approvals) {
            String bid = ap.getLeaveApplication().getBatch().getBatchId();
            if (allowedBatchIds != null && !allowedBatchIds.contains(bid)) continue;
            Map<String, Object> e = new LinkedHashMap<>();
            e.put("type", "LEAVE_" + ap.getDecision().name());
            e.put("title", "Leave " + ap.getDecision().getLabel() + " (" + ap.getLeaveApplication().getLeaveApplicationId() + ")");
            e.put("description", ap.getLeaveApplication().getLearner().getUser().getFullName() + " — " + (ap.getRemarks() != null ? ap.getRemarks() : ""));
            e.put("actor", ap.getReviewerUser() != null ? ap.getReviewerUser().getFullName() : ap.getReviewerRole().name());
            e.put("batchId", bid);
            e.put("timestamp", ap.getDecidedAt().toString());
            events.add(e);
        }

        events.sort((a, b) -> String.valueOf(b.get("timestamp")).compareTo(String.valueOf(a.get("timestamp"))));
        return events.stream().limit(15).toList();
    }

    public String buildDailyCsv(Map<String, Object> dailyReport) {
        StringBuilder sb = new StringBuilder();
        sb.append("Attendance ID,Learner ID,Learner Name,Batch ID,Batch Name,Course,Date,Status,Remarks\n");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> records = (List<Map<String, Object>>) dailyReport.get("records");
        for (Map<String, Object> r : records) {
            sb.append(csv(r.get("attendanceId"))).append(',')
              .append(csv(r.get("learnerId"))).append(',')
              .append(csv(r.get("learnerName"))).append(',')
              .append(csv(r.get("batchId"))).append(',')
              .append(csv(r.get("batchName"))).append(',')
              .append(csv(r.get("courseName"))).append(',')
              .append(csv(r.get("attendanceDate"))).append(',')
              .append(csv(r.get("statusLabel"))).append(',')
              .append(csv(r.get("remarks"))).append('\n');
        }
        return sb.toString();
    }

    public String buildMonthlyCsv(Map<String, Object> monthlyReport) {
        StringBuilder sb = new StringBuilder();
        sb.append("Learner ID,Learner Name,Email,Batch ID,Batch Name,Course,Present,Late,Absent,Approved Leave,Countable Days,Attended Days,Attendance %,Risk Status,Batch Rank\n");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) monthlyReport.get("learnerSummaries");
        for (Map<String, Object> r : rows) {
            sb.append(csv(r.get("learnerId"))).append(',')
              .append(csv(r.get("learnerName"))).append(',')
              .append(csv(r.get("email"))).append(',')
              .append(csv(r.get("batchId"))).append(',')
              .append(csv(r.get("batchName"))).append(',')
              .append(csv(r.get("courseName"))).append(',')
              .append(csv(r.get("presentDays"))).append(',')
              .append(csv(r.get("lateDays"))).append(',')
              .append(csv(r.get("absentDays"))).append(',')
              .append(csv(r.get("approvedLeaveDays"))).append(',')
              .append(csv(r.get("countableDays"))).append(',')
              .append(csv(r.get("attendedDays"))).append(',')
              .append(csv(r.get("attendancePercentage"))).append(',')
              .append(csv(r.get("riskCategory"))).append(',')
              .append(csv(r.get("batchRank"))).append('\n');
        }
        return sb.toString();
    }

    public String buildLearnerCsv(Map<String, Object> report) {
        StringBuilder sb = new StringBuilder();
        sb.append("Attendance ID,Date,Batch ID,Batch Name,Status,Remarks,Leave Application ID\n");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> hist = (List<Map<String, Object>>) report.get("attendanceHistory");
        for (Map<String, Object> r : hist) {
            sb.append(csv(r.get("attendanceId"))).append(',')
              .append(csv(r.get("attendanceDate"))).append(',')
              .append(csv(r.get("batchId"))).append(',')
              .append(csv(r.get("batchName"))).append(',')
              .append(csv(r.get("statusLabel"))).append(',')
              .append(csv(r.get("remarks"))).append(',')
              .append(csv(r.get("leaveApplicationId"))).append('\n');
        }
        return sb.toString();
    }

    private String csv(Object v) {
        if (v == null) return "";
        String s = String.valueOf(v);
        if (s.startsWith("=") || s.startsWith("+") || s.startsWith("-") || s.startsWith("@")) {
            s = "'" + s;
        }
        if (s.contains(",") || s.contains("\"") || s.contains("\n")) {
            return "\"" + s.replace("\"", "\"\"") + "\"";
        }
        return s;
    }
}
