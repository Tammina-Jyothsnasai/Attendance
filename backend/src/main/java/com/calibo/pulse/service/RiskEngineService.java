package com.calibo.pulse.service;

import com.calibo.pulse.entity.Attendance;
import com.calibo.pulse.entity.enums.AttendanceStatus;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class RiskEngineService {

    public static final double DEFAULT_THRESHOLD = 75.0;

    public static class RiskAssessment {
        public double currentPercentage;
        public double requiredPercentage;
        public long attendedDays;
        public long countableDays;
        public long absentDays;
        public long approvedLeaveDays;
        public String riskCategory;   // Safe | Approaching Risk | At Risk | Critical
        public String statusLabel;    // Excellent | Good | Warning | Critical
        public String color;          // green | yellow | orange | red
        public String trend;          // Improving | Stable | Declining | Insufficient Data
        public double recentHalfPercentage;
        public double earlierHalfPercentage;
        public int classesToRecover;
        public int absencesTolerated;
        public String message;
        public String recommendedAction;

        public Map<String, Object> toMap() {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("currentPercentage", currentPercentage);
            m.put("requiredPercentage", requiredPercentage);
            m.put("attendedDays", attendedDays);
            m.put("countableDays", countableDays);
            m.put("absentDays", absentDays);
            m.put("approvedLeaveDays", approvedLeaveDays);
            m.put("riskCategory", riskCategory);
            m.put("statusLabel", statusLabel);
            m.put("color", color);
            m.put("trend", trend);
            m.put("recentHalfPercentage", recentHalfPercentage);
            m.put("earlierHalfPercentage", earlierHalfPercentage);
            m.put("classesToRecover", classesToRecover);
            m.put("absencesTolerated", absencesTolerated);
            m.put("message", message);
            m.put("recommendedAction", recommendedAction);
            m.put("engineType", "Rule-Based Predictive Analytics");
            return m;
        }
    }

    public RiskAssessment assess(AttendanceCalculationService.Stats stats,
                                 List<Attendance> chronologicalRecords,
                                 double thresholdPct) {
        RiskAssessment r = new RiskAssessment();
        r.currentPercentage = stats.attendancePercentage;
        r.requiredPercentage = thresholdPct;
        r.attendedDays = stats.attendedDays;
        r.countableDays = stats.countableDays;
        r.absentDays = stats.absentDays;
        r.approvedLeaveDays = stats.approvedLeaveDays;

        // Calculate recovery / tolerance
        double t = thresholdPct / 100.0;
        if (stats.countableDays == 0) {
            r.riskCategory = "Safe";
            r.statusLabel = "Good";
            r.color = "green";
            r.trend = "Insufficient Data";
            r.classesToRecover = 0;
            r.absencesTolerated = 0;
            r.message = "No countable attendance sessions have been recorded yet.";
            r.recommendedAction = "Attend scheduled sessions regularly once tracking begins.";
            return r;
        }

        // Exact math:
        // Below threshold: (A + x) / (C + x) >= t  =>  x >= (t*C - A) / (1 - t)
        // At/Above threshold: A / (C + y) >= t  =>  y <= (A - t*C) / t
        double a = stats.attendedDays;
        double c = stats.countableDays;

        if (r.currentPercentage < thresholdPct) {
            double needed = (t * c - a) / (1.0 - t);
            r.classesToRecover = Math.max(1, (int) Math.ceil(needed - 1e-9));
            r.absencesTolerated = 0;
        } else {
            double tol = (a - t * c) / t;
            r.classesToRecover = 0;
            r.absencesTolerated = Math.max(0, (int) Math.floor(tol + 1e-9));
        }

        // Recent trend analysis using countable chronological records
        List<Attendance> countable = new ArrayList<>();
        if (chronologicalRecords != null) {
            for (Attendance rec : chronologicalRecords) {
                if (rec.getStatus() == AttendanceStatus.PRESENT
                        || rec.getStatus() == AttendanceStatus.LATE
                        || rec.getStatus() == AttendanceStatus.ABSENT) {
                    countable.add(rec);
                }
            }
        }
        countable.sort(Comparator.comparing(Attendance::getAttendanceDate));

        if (countable.size() >= 4) {
            int mid = countable.size() / 2;
            double earlier = rateOf(countable.subList(0, mid));
            double recent = rateOf(countable.subList(mid, countable.size()));
            r.earlierHalfPercentage = round2(earlier);
            r.recentHalfPercentage = round2(recent);
            double diff = recent - earlier;
            if (diff >= 5.0) {
                r.trend = "Improving";
            } else if (diff <= -5.0) {
                r.trend = "Declining";
            } else {
                r.trend = "Stable";
            }
        } else {
            r.trend = "Insufficient Data";
            r.earlierHalfPercentage = r.currentPercentage;
            r.recentHalfPercentage = r.currentPercentage;
        }

        // Categorize based on transparent documented thresholds
        if (r.currentPercentage >= 90.0) {
            r.riskCategory = "Safe";
            r.statusLabel = "Excellent";
            r.color = "green";
            r.message = String.format(
                "Your current attendance is %.2f%% (above the %.0f%% requirement). You can tolerate up to %d future absence(s) before dropping below %.0f%%.",
                r.currentPercentage, thresholdPct, r.absencesTolerated, thresholdPct);
            r.recommendedAction = "Excellent consistency — keep maintaining your current attendance rhythm.";
        } else if (r.currentPercentage >= 80.0) {
            r.riskCategory = "Safe";
            r.statusLabel = "Good";
            r.color = "green";
            r.message = String.format(
                "Your current attendance is %.2f%%, safely above the %.0f%% requirement. You have room for %d future absence(s) before falling below %.0f%%.",
                r.currentPercentage, thresholdPct, r.absencesTolerated, thresholdPct);
            r.recommendedAction = "Good standing. Continue attending upcoming sessions regularly.";
        } else if (r.currentPercentage >= thresholdPct) {
            r.riskCategory = "Approaching Risk";
            r.statusLabel = "Good";
            r.color = "yellow";
            if ("Declining".equals(r.trend)) {
                r.message = String.format(
                    "Your attendance is %.2f%% and your recent trend is declining (%.1f%% → %.1f%%). You can tolerate %d more absence(s) before falling below %.0f%%.",
                    r.currentPercentage, r.earlierHalfPercentage, r.recentHalfPercentage, r.absencesTolerated, thresholdPct);
            } else {
                r.message = String.format(
                    "Your attendance is %.2f%%. You have limited room for future absences (%d max before dropping below %.0f%%).",
                    r.currentPercentage, r.absencesTolerated, thresholdPct);
            }
            r.recommendedAction = "Try to attend the next few sessions consistently to build a safer buffer above 80%.";
        } else if (r.currentPercentage >= 60.0) {
            r.riskCategory = "At Risk";
            r.statusLabel = "Warning";
            r.color = "orange";
            r.message = String.format(
                "Your current attendance is %.2f%%. You are below the academy's %.0f%% attendance requirement. Attend the next %d consecutive class(es) to recover to %.0f%%, assuming no other attendance changes.",
                r.currentPercentage, thresholdPct, r.classesToRecover, thresholdPct);
            r.recommendedAction = String.format(
                "Attend the next %d consecutive session(s) and discuss any planned absences with your trainer.",
                r.classesToRecover);
        } else {
            r.riskCategory = "Critical";
            r.statusLabel = "Critical";
            r.color = "red";
            r.message = String.format(
                "Your current attendance is %.2f%%, critically below the %.0f%% minimum. Attend the next %d consecutive class(es) to recover to %.0f%%.",
                r.currentPercentage, thresholdPct, r.classesToRecover, thresholdPct);
            r.recommendedAction = "Schedule an immediate check-in with your batch trainer and prioritize full attendance.";
        }

        return r;
    }

    private double rateOf(List<Attendance> slice) {
        if (slice.isEmpty()) return 0.0;
        long att = slice.stream()
            .filter(a -> a.getStatus() == AttendanceStatus.PRESENT || a.getStatus() == AttendanceStatus.LATE)
            .count();
        return (att * 100.0) / slice.size();
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
