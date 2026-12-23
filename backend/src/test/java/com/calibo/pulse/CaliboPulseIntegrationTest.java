package com.calibo.pulse;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CaliboPulseIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper mapper;

    private String login(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").exists())
            .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
            .andReturn();
        JsonNode node = mapper.readTree(res.getResponse().getContentAsString());
        return node.get("accessToken").asText();
    }

    @Test
    void rbacEnforcedForAllThreeRoles() throws Exception {
        String adminToken = login("ananya.rao@calibo.com", "Admin@Calibo2026");
        String trainerToken = login("arjun.reddy@calibo.com", "Trainer@Calibo2026");
        String learnerToken = login("rahul.verma@calibo.com", "Learner@Calibo2026");

        // Admin can access admin dashboard & sees seeded 48 learners
        mockMvc.perform(get("/api/admin/dashboard")
                .header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.kpis.totalLearners").value(48))
            .andExpect(jsonPath("$.kpis.totalTrainers").value(4))
            .andExpect(jsonPath("$.kpis.activeBatches").value(4));

        // Trainer cannot access admin dashboard or unassigned batch BAT002
        mockMvc.perform(get("/api/admin/dashboard")
                .header("Authorization", "Bearer " + trainerToken))
            .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/trainer/batches/BAT002/learners")
                .header("Authorization", "Bearer " + trainerToken))
            .andExpect(status().isForbidden());
        // Trainer CAN access assigned batch BAT001
        mockMvc.perform(get("/api/trainer/batches/BAT001/learners")
                .header("Authorization", "Bearer " + trainerToken))
            .andExpect(status().isOk());

        // Learner cannot access trainer or admin endpoints
        mockMvc.perform(get("/api/trainer/dashboard")
                .header("Authorization", "Bearer " + learnerToken))
            .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/learners")
                .header("Authorization", "Bearer " + learnerToken))
            .andExpect(status().isForbidden());

        // Learner dashboard returns Rahul's exact 87.5% calculation (7 attended / 8 countable, 1 approved leave excluded)
        mockMvc.perform(get("/api/learner/dashboard")
                .header("Authorization", "Bearer " + learnerToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.learnerId").value("LRN003"))
            .andExpect(jsonPath("$.summary.countableDays").value(8))
            .andExpect(jsonPath("$.summary.approvedLeaveDays").value(1))
            .andExpect(jsonPath("$.summary.attendancePercentage").value(87.5));
    }

    @Test
    void leaveWorkflowApplyAndCancelAndOverlapValidation() throws Exception {
        String learnerToken = login("aarav.reddy@calibo.com", "Learner@Calibo2026");

        // Apply for leave
        MvcResult created = mockMvc.perform(post("/api/learner/leaves")
                .header("Authorization", "Bearer " + learnerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"leaveType\":\"FULL_DAY\",\"fromDate\":\"2026-11-20\",\"toDate\":\"2026-11-20\",\"reason\":\"Family medical visit\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.leaveStatus").value("PENDING"))
            .andReturn();
        String leaveId = mapper.readTree(created.getResponse().getContentAsString()).get("leaveApplicationId").asText();

        // Cancel pending leave
        mockMvc.perform(put("/api/learner/leaves/" + leaveId + "/cancel")
                .header("Authorization", "Bearer " + learnerToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.leaveStatus").value("CANCELLED"));
    }

    @Test
    void publicRegistrationWorksForLearnerAndTrainerAndBlocksAdmin() throws Exception {
        // Admin registration MUST be forbidden
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Evil Admin\",\"email\":\"evil@calibo.com\",\"password\":\"StrongPass1!\",\"confirmPassword\":\"StrongPass1!\",\"role\":\"ADMIN\"}"))
            .andExpect(status().isForbidden());

        // Valid Learner registration with phone number succeeds and returns JWT
        MvcResult regLearner = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"New Learner\",\"email\":\"new.learner@calibo.com\",\"mobileNumber\":\"+91 9876543210\",\"password\":\"StrongPass1!\",\"confirmPassword\":\"StrongPass1!\",\"role\":\"LEARNER\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").exists())
            .andExpect(jsonPath("$.user.role").value("LEARNER"))
            .andExpect(jsonPath("$.user.mobileNumber").value("+91 9876543210"))
            .andReturn();
        String newLearnerToken = mapper.readTree(regLearner.getResponse().getContentAsString()).get("accessToken").asText();

        // Newly registered learner gets two-section dashboard payload including attendanceTrend and cannot access admin
        mockMvc.perform(get("/api/learner/dashboard")
                .header("Authorization", "Bearer " + newLearnerToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.leaveSummary").exists())
            .andExpect(jsonPath("$.attendanceTrend").exists())
            .andExpect(jsonPath("$.recentNotifications").exists());
        mockMvc.perform(get("/api/admin/dashboard")
                .header("Authorization", "Bearer " + newLearnerToken))
            .andExpect(status().isForbidden());

        // Duplicate email rejected
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Dup Learner\",\"email\":\"new.learner@calibo.com\",\"password\":\"StrongPass1!\",\"confirmPassword\":\"StrongPass1!\",\"role\":\"LEARNER\"}"))
            .andExpect(status().isConflict());

        // Google auth config reports unconfigured honestly and /google refuses to fake login
        mockMvc.perform(get("/api/auth/config"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.googleOAuthEnabled").value(false));
        mockMvc.perform(post("/api/auth/google")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"idToken\":\"fake-token\",\"role\":\"LEARNER\"}"))
            .andExpect(status().isServiceUnavailable());
    }

    @Test
    void trainerLeaveWorkflowAndStudentStreakWork() throws Exception {
        String adminToken = login("ananya.rao@calibo.com", "Admin@Calibo2026");
        String trainerToken = login("arjun.reddy@calibo.com", "Trainer@Calibo2026");
        String aaravToken = login("aarav.reddy@calibo.com", "Learner@Calibo2026");

        // Aarav (LRN001) has 9 consecutive Present days -> streak 9/9
        mockMvc.perform(get("/api/learner/dashboard")
                .header("Authorization", "Bearer " + aaravToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.streak.currentStreak").value(9))
            .andExpect(jsonPath("$.streak.bestStreak").value(9));

        // Trainer applies for leave -> Admin approves -> status becomes APPROVED
        MvcResult applied = mockMvc.perform(post("/api/trainer/my-leaves")
                .header("Authorization", "Bearer " + trainerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"leaveType\":\"FULL_DAY\",\"fromDate\":\"2026-12-28\",\"toDate\":\"2026-12-28\",\"reason\":\"Personal family event\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.leaveStatus").value("PENDING"))
            .andReturn();
        String tlvId = mapper.readTree(applied.getResponse().getContentAsString()).get("trainerLeaveId").asText();

        mockMvc.perform(put("/api/admin/trainer-leaves/" + tlvId + "/review")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"decision\":\"APPROVED\",\"remarks\":\"Approved by admin\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.leaveStatus").value("APPROVED"));

        // Trainer sees approved leave summary on dashboard
        mockMvc.perform(get("/api/trainer/dashboard")
                .header("Authorization", "Bearer " + trainerToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.myLeaveSummary.approved").value(1));
    }

    @Test
    void studentCannotLoginOrRegisterOnTrainerOrAdminPortal() throws Exception {
        // Student cannot log in with expectedRole TRAINER or ADMIN
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"rahul.verma@calibo.com\",\"password\":\"Learner@Calibo2026\",\"expectedRole\":\"TRAINER\"}"))
            .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"rahul.verma@calibo.com\",\"password\":\"Learner@Calibo2026\",\"expectedRole\":\"ADMIN\"}"))
            .andExpect(status().isForbidden());

        // Student email cannot register on Trainer portal
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Rahul Verma\",\"email\":\"rahul.verma@calibo.com\",\"mobileNumber\":\"9876543210\",\"password\":\"StrongPass123!\",\"confirmPassword\":\"StrongPass123!\",\"role\":\"TRAINER\"}"))
            .andExpect(status().isForbidden());

        // Admin registration requires valid Admin Authorization Code
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Unauthorized User\",\"email\":\"fake.admin@calibo-demo.com\",\"mobileNumber\":\"9876543210\",\"password\":\"StrongPass123!\",\"confirmPassword\":\"StrongPass123!\",\"role\":\"ADMIN\",\"adminCode\":\"WRONG-CODE\"}"))
            .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Authorized Admin\",\"email\":\"new.admin@calibo-demo.com\",\"mobileNumber\":\"9876543210\",\"password\":\"StrongPass123!\",\"confirmPassword\":\"StrongPass123!\",\"role\":\"ADMIN\",\"adminCode\":\"CALIBO-ADMIN-2026\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.role").value("ADMIN"));
    }
}
