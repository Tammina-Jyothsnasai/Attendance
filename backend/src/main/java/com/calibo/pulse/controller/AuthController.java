package com.calibo.pulse.controller;

import com.calibo.pulse.entity.Learner;
import com.calibo.pulse.entity.Trainer;
import com.calibo.pulse.entity.User;
import com.calibo.pulse.entity.enums.AccountStatus;
import com.calibo.pulse.entity.enums.Role;
import com.calibo.pulse.exception.ApiException;
import com.calibo.pulse.repository.LearnerRepository;
import com.calibo.pulse.repository.TrainerRepository;
import com.calibo.pulse.repository.UserRepository;
import com.calibo.pulse.security.JwtService;
import com.calibo.pulse.service.CurrentUserService;
import com.calibo.pulse.service.IdGeneratorService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepo;
    private final TrainerRepository trainerRepo;
    private final LearnerRepository learnerRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CurrentUserService currentUserService;
    private final IdGeneratorService idGen;
    private final String googleClientId;
    private final String adminRegistrationCode;
    private final RestTemplate restTemplate = new RestTemplate();

    public AuthController(UserRepository userRepo,
                          TrainerRepository trainerRepo,
                          LearnerRepository learnerRepo,
                          PasswordEncoder passwordEncoder,
                          JwtService jwtService,
                          CurrentUserService currentUserService,
                          IdGeneratorService idGen,
                          @Value("${app.google.client-id:}") String googleClientId,
                          @Value("${app.admin.registration-code:CALIBO-ADMIN-2026}") String adminRegistrationCode) {
        this.userRepo = userRepo;
        this.trainerRepo = trainerRepo;
        this.learnerRepo = learnerRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.currentUserService = currentUserService;
        this.idGen = idGen;
        this.googleClientId = googleClientId == null ? "" : googleClientId.trim();
        this.adminRegistrationCode = adminRegistrationCode == null ? "" : adminRegistrationCode.trim();
    }

    @GetMapping("/config")
    public Map<String, Object> authConfig() {
        boolean enabled = !googleClientId.isEmpty();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("googleOAuthEnabled", enabled);
        if (enabled) {
            out.put("googleClientId", googleClientId);
        }
        return out;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> req) {
        String email = req.getOrDefault("email", "").trim().toLowerCase();
        String password = req.getOrDefault("password", "");
        String expectedRole = req.getOrDefault("expectedRole", "").trim().toUpperCase();
        if (email.isEmpty() || password.isEmpty()) {
            throw ApiException.badRequest("Email and password are required.");
        }

        User user = userRepo.findByEmailIgnoreCase(email)
            .orElseThrow(() -> ApiException.unauthorized("Invalid email or password."));

        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw ApiException.forbidden("Your account is inactive. Please contact the administrator.");
        }
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password.");
        }
        if (!expectedRole.isEmpty() && !user.getRole().name().equals(expectedRole)) {
            throw ApiException.forbidden(
                "This account belongs to the " + roleDisplayName(user.getRole())
                    + " role and cannot sign in on the " + roleDisplayName(expectedRole) + " portal."
            );
        }

        return issueSessionResponse(user);
    }

    @PostMapping("/register")
    @Transactional
    public Map<String, Object> register(@RequestBody Map<String, String> req) {
        String fullName = req.getOrDefault("fullName", "").trim();
        String email = req.getOrDefault("email", "").trim().toLowerCase();
        String mobileNumber = req.getOrDefault("mobileNumber", "").trim();
        String password = req.getOrDefault("password", "");
        String confirmPassword = req.getOrDefault("confirmPassword", password);
        String roleRaw = req.getOrDefault("role", "LEARNER").trim().toUpperCase();

        if (fullName.length() < 2) {
            throw ApiException.badRequest("Full name must be at least 2 characters.");
        }
        if (email.isEmpty() || !email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw ApiException.badRequest("Please enter a valid email address.");
        }
        if (!mobileNumber.isEmpty() && !mobileNumber.matches("^[+0-9\\-\\s()]{7,20}$")) {
            throw ApiException.badRequest("Please enter a valid phone number.");
        }
        if (password.length() < 8) {
            throw ApiException.badRequest("Password must be at least 8 characters long.");
        }
        if (!password.equals(confirmPassword)) {
            throw ApiException.badRequest("Password and confirm password do not match.");
        }
        Role role;
        if ("ADMIN".equals(roleRaw)) {
            String adminCode = req.getOrDefault("adminCode", "").trim();
            if (adminRegistrationCode.isEmpty() || !adminRegistrationCode.equals(adminCode)) {
                throw ApiException.forbidden("Invalid Admin authorization code. Only authorized administrators can register.");
            }
            role = Role.ADMIN;
        } else if ("TRAINER".equals(roleRaw)) {
            role = Role.TRAINER;
        } else if ("LEARNER".equals(roleRaw)) {
            role = Role.LEARNER;
        } else {
            throw ApiException.badRequest("Role must be ADMIN, TRAINER, or LEARNER.");
        }

        userRepo.findByEmailIgnoreCase(email).ifPresent(existing -> {
            if (existing.getRole() != role) {
                throw ApiException.forbidden(
                    "This email is already registered as a " + roleDisplayName(existing.getRole())
                        + " and cannot register on the " + roleDisplayName(role) + " portal."
                );
            }
            throw ApiException.conflict("An account with this email address already exists.");
        });

        User user = createUserWithProfile(fullName, email, mobileNumber, password, role);
        return issueSessionResponse(user);
    }

    @PostMapping("/google")
    @Transactional
    @SuppressWarnings("unchecked")
    public Map<String, Object> googleSignIn(@RequestBody Map<String, String> req) {
        if (googleClientId.isEmpty()) {
            throw new ApiException(503,
                "Google Sign-In is not configured on this server. Set the GOOGLE_CLIENT_ID environment variable to enable real Google OAuth.");
        }

        String idToken = req.getOrDefault("idToken", "").trim();
        String requestedRole = req.getOrDefault("role", "LEARNER").trim().toUpperCase();
        String expectedRole = req.getOrDefault("expectedRole", "").trim().toUpperCase();
        if (idToken.isEmpty()) {
            throw ApiException.badRequest("Google ID token is required.");
        }
        if ("ADMIN".equals(requestedRole)) {
            throw ApiException.forbidden("Administrator accounts cannot be registered via Google Sign-In.");
        }

        Map<String, Object> tokenInfo;
        try {
            ResponseEntity<Map> resp = restTemplate.getForEntity(
                "https://oauth2.googleapis.com/tokeninfo?id_token={token}",
                Map.class,
                idToken
            );
            tokenInfo = resp.getBody();
        } catch (RestClientException ex) {
            throw ApiException.unauthorized("Could not verify Google sign-in token. Please try again.");
        }

        if (tokenInfo == null) {
            throw ApiException.unauthorized("Invalid Google sign-in token.");
        }
        String aud = String.valueOf(tokenInfo.getOrDefault("aud", ""));
        if (!googleClientId.equals(aud)) {
            throw ApiException.unauthorized("Google token audience mismatch.");
        }
        String emailVerified = String.valueOf(tokenInfo.getOrDefault("email_verified", "false"));
        if (!"true".equalsIgnoreCase(emailVerified)) {
            throw ApiException.unauthorized("Your Google email address is not verified.");
        }
        String email = String.valueOf(tokenInfo.getOrDefault("email", "")).trim().toLowerCase();
        if (email.isEmpty()) {
            throw ApiException.unauthorized("Google account did not return an email address.");
        }
        String fullName = String.valueOf(tokenInfo.getOrDefault("name", email.split("@")[0])).trim();

        User user = userRepo.findByEmailIgnoreCase(email).orElseGet(() -> {
            Role role = "TRAINER".equals(requestedRole) ? Role.TRAINER : Role.LEARNER;
            return createUserWithProfile(fullName, email, "", UUID.randomUUID().toString(), role);
        });

        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw ApiException.forbidden("Your account is inactive. Please contact the administrator.");
        }
        if (!expectedRole.isEmpty() && !user.getRole().name().equals(expectedRole)) {
            throw ApiException.forbidden(
                "This Google account is registered as " + roleDisplayName(user.getRole())
                    + " and cannot sign in on the " + roleDisplayName(expectedRole) + " portal."
            );
        }

        return issueSessionResponse(user);
    }

    private String roleDisplayName(Role role) {
        return switch (role) {
            case ADMIN -> "Admin";
            case TRAINER -> "Trainer";
            case LEARNER -> "Student";
        };
    }

    private String roleDisplayName(String roleRaw) {
        return switch (roleRaw == null ? "" : roleRaw.trim().toUpperCase()) {
            case "ADMIN" -> "Admin";
            case "TRAINER" -> "Trainer";
            case "LEARNER", "STUDENT" -> "Student";
            default -> roleRaw;
        };
    }

    @PostMapping("/refresh")
    public Map<String, Object> refresh(@RequestBody Map<String, String> req) {
        String refreshToken = req.getOrDefault("refreshToken", "").trim();
        if (refreshToken.isEmpty() || !jwtService.isValidToken(refreshToken, "refresh")) {
            throw ApiException.unauthorized("Invalid or expired refresh token. Please sign in again.");
        }
        String email = jwtService.extractEmail(refreshToken);
        User user = userRepo.findByEmailIgnoreCase(email)
            .orElseThrow(() -> ApiException.unauthorized("User account not found."));
        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw ApiException.forbidden("Account is inactive.");
        }
        return issueSessionResponse(user);
    }

    @PostMapping("/logout")
    public Map<String, Object> logout() {
        return Map.of("message", "Logged out successfully.");
    }

    @GetMapping("/me")
    public Map<String, Object> me() {
        return buildUserDto(currentUserService.requireUser());
    }

    @PutMapping("/profile")
    public Map<String, Object> updateProfile(@RequestBody Map<String, String> req) {
        User u = currentUserService.requireUser();
        User managed = userRepo.findById(u.getUserId())
            .orElseThrow(() -> ApiException.notFound("User not found."));

        String fullName = req.get("fullName");
        String mobile = req.get("mobileNumber");
        if (fullName != null && !fullName.trim().isEmpty()) {
            managed.setFullName(fullName.trim());
        }
        if (mobile != null) {
            managed.setMobileNumber(mobile.trim());
        }
        userRepo.save(managed);
        return buildUserDto(managed);
    }

    @PostMapping("/change-password")
    public Map<String, Object> changePassword(@RequestBody Map<String, String> req) {
        User u = currentUserService.requireUser();
        User managed = userRepo.findById(u.getUserId())
            .orElseThrow(() -> ApiException.notFound("User not found."));

        String currentPassword = req.getOrDefault("currentPassword", "");
        String newPassword = req.getOrDefault("newPassword", "");
        if (currentPassword.isEmpty() || newPassword.isEmpty()) {
            throw ApiException.badRequest("Current password and new password are required.");
        }
        if (!passwordEncoder.matches(currentPassword, managed.getPasswordHash())) {
            throw ApiException.badRequest("Current password is incorrect.");
        }
        if (newPassword.length() < 8) {
            throw ApiException.badRequest("New password must be at least 8 characters long.");
        }
        managed.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepo.save(managed);
        return Map.of("message", "Password updated successfully.");
    }

    @PostMapping("/forgot-password")
    public Map<String, Object> forgotPassword(@RequestBody Map<String, String> req) {
        String email = req.getOrDefault("email", "").trim().toLowerCase();
        if (email.isEmpty() || !email.contains("@")) {
            throw ApiException.badRequest("Please enter a valid registered email address.");
        }
        return Map.of(
            "message", "If an account exists for " + email + ", password reset instructions have been logged for your academy administrator."
        );
    }

    private User createUserWithProfile(String fullName, String email, String mobileNumber, String rawPassword, Role role) {
        String id;
        if (role == Role.ADMIN) {
            id = idGen.nextId("User", "userId", "ADM", 3);
        } else if (role == Role.TRAINER) {
            id = idGen.nextId("Trainer", "trainerId", "TRN", 3);
        } else {
            id = idGen.nextId("Learner", "learnerId", "LRN", 3);
        }

        User u = new User();
        u.setUserId(id);
        u.setFullName(fullName);
        u.setEmail(email);
        u.setMobileNumber(mobileNumber == null || mobileNumber.isBlank() ? null : mobileNumber.trim());
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setRole(role);
        u.setAccountStatus(AccountStatus.ACTIVE);
        u.setDemoData(false);
        userRepo.save(u);

        if (role == Role.TRAINER) {
            Trainer t = new Trainer();
            t.setTrainerId(id);
            t.setUser(u);
            t.setSpecialization("Technical Training");
            t.setAccountStatus(AccountStatus.ACTIVE);
            trainerRepo.save(t);
        } else if (role == Role.LEARNER) {
            Learner l = new Learner();
            l.setLearnerId(id);
            l.setUser(u);
            l.setCourseName("Pending Batch Assignment");
            l.setJoiningDate(LocalDate.now());
            l.setAccountStatus(AccountStatus.ACTIVE);
            learnerRepo.save(l);
        }
        return u;
    }

    private Map<String, Object> issueSessionResponse(User user) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("accessToken", jwtService.generateAccessToken(user));
        res.put("refreshToken", jwtService.generateRefreshToken(user));
        res.put("tokenType", "Bearer");
        res.put("expiresInMs", jwtService.getAccessExpirationMs());
        res.put("user", buildUserDto(user));
        return res;
    }

    private Map<String, Object> buildUserDto(User u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("userId", u.getUserId());
        m.put("fullName", u.getFullName());
        m.put("email", u.getEmail());
        m.put("mobileNumber", u.getMobileNumber());
        m.put("role", u.getRole().name());
        m.put("accountStatus", u.getAccountStatus().name());
        m.put("demoData", u.isDemoData());

        trainerRepo.findByUserUserId(u.getUserId()).ifPresent((Trainer t) -> {
            m.put("trainerId", t.getTrainerId());
            m.put("specialization", t.getSpecialization());
        });
        learnerRepo.findByUserUserId(u.getUserId()).ifPresent((Learner l) -> {
            m.put("learnerId", l.getLearnerId());
            m.put("courseName", l.getCourseName());
            m.put("joiningDate", l.getJoiningDate().toString());
            m.put("batchId", l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchId() : null);
            m.put("batchName", l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchName() : null);
        });
        return m;
    }
}
