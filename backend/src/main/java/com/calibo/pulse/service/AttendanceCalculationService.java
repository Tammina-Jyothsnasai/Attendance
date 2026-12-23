package com.calibo.pulse.service;

import com.calibo.pulse.entity.Attendance;
import com.calibo.pulse.entity.Holiday;
import com.calibo.pulse.entity.enums.AttendanceStatus;
import com.calibo.pulse.repository.HolidayRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AttendanceCalculationService {

    private final HolidayRepository holidayRepository;

    public AttendanceCalculationService(HolidayRepository holidayRepository) {
        this.holidayRepository = holidayRepository;
    }

    public static class Stats {
        public long totalRecordedDays;
        public long presentDays;
        public long lateDays;
        public long absentDays;
        public long approvedLeaveDays;
        public long pendingDays;
        public long holidayDaysExcluded;
        public long attendedDays;       // present + late
        public long countableDays;      // present + late + absent
        public double attendancePercentage;

        public Stats() {}

        public Map<String, Object> toMap() {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("totalRecordedDays", totalRecordedDays);
            m.put("presentDays", presentDays);
            m.put("lateDays", lateDays);
            m.put("absentDays", absentDays);
            m.put("approvedLeaveDays", approvedLeaveDays);
            m.put("pendingDays", pendingDays);
            m.put("holidayDaysExcluded", holidayDaysExcluded);
            m.put("attendedDays", attendedDays);
            m.put("countableDays", countableDays);
            m.put("attendancePercentage", attendancePercentage);
            return m;
        }
    }

    public Set<LocalDate> getHolidayDates(String batchId) {
        List<Holiday> holidays = holidayRepository.findAllByOrderByHolidayDateAsc();
        Set<LocalDate> dates = new HashSet<>();
        for (Holiday h : holidays) {
            String scope = h.getApplicableTo() == null ? "All Batches" : h.getApplicableTo().trim();
            if ("All Batches".equalsIgnoreCase(scope) || (batchId != null && scope.equalsIgnoreCase(batchId))) {
                dates.add(h.getHolidayDate());
            }
        }
        return dates;
    }

    public boolean isHoliday(LocalDate date, String batchId) {
        return getHolidayDates(batchId).contains(date);
    }

    public Stats calculate(List<Attendance> records) {
        Map<String, Set<LocalDate>> holidayCache = new HashMap<>();
        Stats s = new Stats();
        if (records == null || records.isEmpty()) {
            return s;
        }

        for (Attendance a : records) {
            String bId = a.getBatch() != null ? a.getBatch().getBatchId() : null;
            Set<LocalDate> hols = holidayCache.computeIfAbsent(
                bId == null ? "_ALL_" : bId, k -> getHolidayDates(bId));

            if (hols.contains(a.getAttendanceDate())) {
                s.holidayDaysExcluded++;
                continue;
            }

            s.totalRecordedDays++;
            AttendanceStatus st = a.getStatus();
            if (st == AttendanceStatus.PRESENT) {
                s.presentDays++;
            } else if (st == AttendanceStatus.LATE) {
                s.lateDays++;
            } else if (st == AttendanceStatus.ABSENT) {
                s.absentDays++;
            } else if (st == AttendanceStatus.ON_LEAVE) {
                s.approvedLeaveDays++;
            } else if (st == AttendanceStatus.PENDING) {
                s.pendingDays++;
            }
        }

        s.attendedDays = s.presentDays + s.lateDays;
        s.countableDays = s.presentDays + s.lateDays + s.absentDays;
        s.attendancePercentage = computePercentage(s.attendedDays, s.countableDays);
        return s;
    }

    public double computePercentage(long attended, long countable) {
        if (countable <= 0) return 0.0;
        return BigDecimal.valueOf((attended * 100.0) / countable)
            .setScale(2, RoundingMode.HALF_UP)
            .doubleValue();
    }

    public Map<String, Stats> calculateByLearner(List<Attendance> records) {
        Map<String, List<Attendance>> grouped = records.stream()
            .collect(Collectors.groupingBy(a -> a.getLearner().getLearnerId()));
        Map<String, Stats> result = new LinkedHashMap<>();
        grouped.forEach((lid, list) -> result.put(lid, calculate(list)));
        return result;
    }
}
