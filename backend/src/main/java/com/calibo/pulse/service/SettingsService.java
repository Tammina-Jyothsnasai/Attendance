package com.calibo.pulse.service;

import com.calibo.pulse.entity.SystemSetting;
import com.calibo.pulse.repository.SystemSettingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class SettingsService {

    public static final String KEY_LEAVE_APPROVAL_AUTHORITY = "leave_approval_authority";
    public static final String KEY_PAST_DATE_LEAVE_POLICY = "past_date_leave_policy";
    public static final String KEY_PAST_DATE_LEAVE_MAX_DAYS = "past_date_leave_max_days";
    public static final String KEY_CORRECTION_WINDOW_DAYS = "correction_window_days";
    public static final String KEY_MIN_ATTENDANCE_THRESHOLD = "min_attendance_threshold";

    private final SystemSettingRepository repo;

    public SettingsService(SystemSettingRepository repo) {
        this.repo = repo;
    }

    @Transactional
    public void ensureDefaults() {
        putIfAbsent(KEY_LEAVE_APPROVAL_AUTHORITY, "TRAINER_AND_ADMIN",
            "Who can approve/reject leave requests: TRAINER_AND_ADMIN or ADMIN_ONLY");
        putIfAbsent(KEY_PAST_DATE_LEAVE_POLICY, "ALLOW",
            "Past-date leave policy: ALLOW, WITHIN_DAYS, or DISALLOW");
        putIfAbsent(KEY_PAST_DATE_LEAVE_MAX_DAYS, "7",
            "Maximum days in the past allowed when policy is WITHIN_DAYS");
        putIfAbsent(KEY_CORRECTION_WINDOW_DAYS, "14",
            "Number of days within which trainers can correct submitted attendance");
        putIfAbsent(KEY_MIN_ATTENDANCE_THRESHOLD, "75",
            "Minimum required attendance percentage threshold");
    }

    private void putIfAbsent(String key, String value, String desc) {
        if (!repo.existsById(key)) {
            repo.save(new SystemSetting(key, value, desc));
        }
    }

    public String get(String key, String fallback) {
        return repo.findById(key).map(SystemSetting::getSettingValue).orElse(fallback);
    }

    public double getDouble(String key, double fallback) {
        try {
            return Double.parseDouble(get(key, String.valueOf(fallback)));
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }

    public int getInt(String key, int fallback) {
        try {
            return Integer.parseInt(get(key, String.valueOf(fallback)));
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }

    public List<Map<String, Object>> getAll() {
        ensureDefaults();
        List<Map<String, Object>> list = new ArrayList<>();
        for (SystemSetting s : repo.findAll()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("key", s.getSettingKey());
            m.put("value", s.getSettingValue());
            m.put("description", s.getDescription());
            m.put("updatedBy", s.getUpdatedBy());
            m.put("updatedAt", s.getUpdatedAt() != null ? s.getUpdatedAt().toString() : null);
            list.add(m);
        }
        return list;
    }

    @Transactional
    public List<Map<String, Object>> updateSettings(Map<String, String> updates, String adminUserId) {
        ensureDefaults();
        updates.forEach((k, v) -> {
            if (v == null || v.isBlank()) return;
            SystemSetting s = repo.findById(k).orElse(new SystemSetting(k, v.trim(), "Custom setting"));
            s.setSettingValue(v.trim());
            s.setUpdatedBy(adminUserId);
            repo.save(s);
        });
        return getAll();
    }
}
