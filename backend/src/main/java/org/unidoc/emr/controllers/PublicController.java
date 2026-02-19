package org.unidoc.emr.controllers;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.unidoc.emr.controllers.PdfController.PdfGenerationRequest;
import org.unidoc.emr.controllers.UserController.AppointmentDetailsWithPdfRequest;
import org.unidoc.emr.models.Appointment;
import org.unidoc.emr.models.ConsultationNote;
import org.unidoc.emr.models.PatientProfile;
import org.unidoc.emr.models.Roles;
import org.unidoc.emr.models.Tenant;
import org.unidoc.emr.models.User;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.AppointmentRepository;
import org.unidoc.emr.repositories.PatientProfileRepository;
import org.unidoc.emr.repositories.RolesRepository;
import org.unidoc.emr.repositories.TenantRepository;
import org.unidoc.emr.repositories.UserRepository;
import org.unidoc.emr.utils.EncryptionUtil;
import org.unidoc.emr.utils.Json;
import org.unidoc.emr.services.TwilioService;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/public-apis")
public class PublicController {
    @Value("${app.environment:local}")
    private String environment;
    @Autowired
    private UserRepository userRepo;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private PatientProfileRepository patientProfileRepo;

    @Autowired
    private RolesRepository rolesRepo;

    @Autowired
    private TenantRepository tenantRepo;

    @Autowired
    private TwilioService twilioService;
    private final UserController userController;

    public PublicController(UserController userController) {
        this.userController = userController;
    }

    // DTO classes
    public record CheckPatientRequest(String mobile, Long tenantId) {
    }

    public record DoctorsRequest(String keywords, Long tenantId) {
    }

    public record GetDoctorTimeSlotsRequest(Long doctorId, String appointmentDate, Long tenantId) {
    }

    public record BookAppointmentRequest(
            Long tenantId,
            String mobile,
            String firstName,
            String lastName,
            String gender,
            String dateOfBirth,
            Long doctorId,
            String appointmentDate,
            String appointmentTime,
            Boolean isNewPatient) {
    }

    /**
     * Check if patient exists by mobile number (tenant-specific)
     */
    @PostMapping("/check-patient")
    public EncryptedResponse checkPatient(@RequestBody EncryptedRequest req) throws Exception {
        CheckPatientRequest body = Json.deserialize(CheckPatientRequest.class, req.data());

        System.out.println("=== Check Patient Request ===");
        System.out.println("Mobile: " + body.mobile());
        System.out.println("Tenant ID: " + body.tenantId());

        if (body.tenantId() == null) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("data", null);
            response.put("message", "Tenant ID is required");
            return new EncryptedResponse(response);
        }

        // Find patient by mobile number (tenant-agnostic for now, will verify tenant in
        // booking)
        Map<String, Object> patient = userRepo.findPatientByMobile(body.mobile());

        if (patient != null && !patient.isEmpty()) {
            return new EncryptedResponse(Map.of(
                    "success", true,
                    "data", patient));
        } else {
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("data", null);
            response.put("message", "Patient not found");
            return new EncryptedResponse(response);
        }
    }

    /**
     * Get doctors for a tenant
     */
    @PostMapping("/doctors")
    public EncryptedResponse getDoctors(@RequestBody EncryptedRequest req) throws Exception {
        DoctorsRequest body = Json.deserialize(DoctorsRequest.class, req.data());

        if (body.tenantId() == null) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("data", new ArrayList<>());
            response.put("message", "Tenant ID is required");
            return new EncryptedResponse(response);
        }

        // Get doctors for specific tenant only
        List<Map<String, Object>> doctors = userRepo.getDoctors(body.keywords(), body.tenantId());

        System.out
                .println("Found " + (doctors != null ? doctors.size() : 0) + " doctors for tenant " + body.tenantId());

        return new EncryptedResponse(Map.of(
                "success", true,
                "data", doctors != null ? doctors : new ArrayList<>()));
    }

    /**
     * Get doctor's available time slots (tenant-verified)
     */
    @PostMapping("/get-doctor-timeslots")
    public EncryptedResponse getDoctorTimeSlots(@RequestBody EncryptedRequest req) throws Exception {
        GetDoctorTimeSlotsRequest body = Json.deserialize(GetDoctorTimeSlotsRequest.class, req.data());

        System.out.println("=== Get Time Slots Request ===");
        System.out.println("Doctor ID: " + body.doctorId());
        System.out.println("Appointment Date: " + body.appointmentDate());
        System.out.println("Tenant ID: " + body.tenantId());

        if (body.tenantId() == null) {
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "data", List.of(),
                    "message", "Tenant ID is required"));
        }

        // Verify doctor belongs to the tenant
        User doctor = userRepo.findById(body.doctorId()).orElse(null);
        if (doctor == null) {
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "data", List.of(),
                    "message", "Doctor not found"));
        }

        if (doctor.getTenant() == null || !doctor.getTenant().getId().equals(body.tenantId())) {
            System.out.println("Doctor does not belong to tenant " + body.tenantId());
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "data", List.of(),
                    "message", "Doctor does not belong to this facility"));
        }

        var scheduleData = userRepo.getDoctorSchedule(body.doctorId());

        if (scheduleData == null || scheduleData.isEmpty()) {
            return new EncryptedResponse(Map.of("success", true, "data", List.of()));
        }

        Object scheduleObj = scheduleData.get("schedule");
        if (scheduleObj == null) {
            return new EncryptedResponse(Map.of("success", true, "data", List.of()));
        }

        Map<String, Object> schedule;
        if (scheduleObj instanceof String) {
            @SuppressWarnings("unchecked")
            Map<String, Object> parsed = new com.fasterxml.jackson.databind.ObjectMapper()
                    .readValue((String) scheduleObj, Map.class);
            schedule = parsed;
        } else {
            @SuppressWarnings("unchecked")
            Map<String, Object> casted = (Map<String, Object>) scheduleObj;
            schedule = casted;
        }

        if (schedule == null || schedule.isEmpty()) {
            return new EncryptedResponse(Map.of("success", true, "data", List.of()));
        }

        LocalDate date = LocalDate.parse(body.appointmentDate());
        String dayOfWeek = date.getDayOfWeek().toString();
        String capitalizedDay = dayOfWeek.charAt(0) + dayOfWeek.substring(1).toLowerCase();
        Set<String> allTimeSlots = new TreeSet<>();

        if (schedule.containsKey("schedules")) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> schedulesList = (List<Map<String, Object>>) schedule.get("schedules");

            for (Map<String, Object> sched : schedulesList) {
                Object activeObj = sched.get("active");
                boolean isActive = activeObj == null || (activeObj instanceof Boolean && (Boolean) activeObj);

                if (!isActive)
                    continue;

                String scheduleDay = (String) sched.get("day");
                if (scheduleDay != null &&
                        (scheduleDay.equalsIgnoreCase(dayOfWeek) || scheduleDay.equalsIgnoreCase(capitalizedDay))) {
                    if (sched.containsKey("startTime") && sched.containsKey("endTime")) {
                        String startTime = (String) sched.get("startTime");
                        String endTime = (String) sched.get("endTime");
                        Object slotDurationObj = sched.get("slotDuration");

                        int slotDuration = 30;
                        if (slotDurationObj != null) {
                            if (slotDurationObj instanceof String) {
                                slotDuration = Integer.parseInt((String) slotDurationObj);
                            } else if (slotDurationObj instanceof Number) {
                                slotDuration = ((Number) slotDurationObj).intValue();
                            }
                        }

                        List<String> slots = generateTimeSlots(startTime, endTime, slotDuration);
                        allTimeSlots.addAll(slots);
                    }
                }
            }
        }

        return new EncryptedResponse(Map.of("success", true, "data", new ArrayList<>(allTimeSlots)));
    }

    /**
     * Book appointment (with or without patient registration) - tenant-verified
     */

    @Transactional
    @PostMapping("/book-appointment")
    public EncryptedResponse bookAppointment(@RequestBody EncryptedRequest req) throws Exception {
        BookAppointmentRequest body = Json.deserialize(BookAppointmentRequest.class, req.data());

        System.out.println("=== Book Appointment Request ===");
        System.out.println("Mobile: " + body.mobile());
        System.out.println("Is New Patient: " + body.isNewPatient());
        System.out.println("Tenant ID: " + body.tenantId());

        if (body.tenantId() == null) {
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "message", "Tenant ID is required"));
        }

        Tenant tenant = tenantRepo.findById(body.tenantId())
                .orElseThrow(() -> new RuntimeException("Tenant not found"));

        Long patientId;
        String patientName = "";

        if (body.isNewPatient() != null && body.isNewPatient()) {
            Map<String, Object> existingPatient = userRepo.findPatientByMobile(body.mobile());
            if (existingPatient != null && existingPatient.containsKey("id")) {
                return new EncryptedResponse(Map.of(
                        "success", false,
                        "message", "Patient with this mobile number already exists"));
            }

            Roles patientRole = rolesRepo.findByRole("PATIENT")
                    .orElseThrow(() -> new RuntimeException("PATIENT role not found"));

            User newPatient = new User();
            newPatient.setMobile(body.mobile());
            newPatient.setFirstName(body.firstName());
            newPatient.setLastName(body.lastName());
            newPatient.setGender(body.gender());
            newPatient.setDateOfBirth(LocalDate.parse(body.dateOfBirth()));
            newPatient.setEmail(body.mobile() + "@patient.temp");
            newPatient.setTenant(tenant);
            newPatient.setCreatedAt(LocalDateTime.now());
            newPatient.setUpdatedAt(LocalDateTime.now());
            newPatient.setIsActive(true);
            newPatient.setIsDeleted(false);

            Set<Roles> roles = new HashSet<>();
            roles.add(patientRole);
            newPatient.setRoles(roles);

            newPatient = userRepo.save(newPatient);
            patientId = newPatient.getId();
            patientName = body.firstName() + " " + body.lastName();

            PatientProfile patientProfile = new PatientProfile();
            patientProfile.setUser(newPatient);
            patientProfile.setBloodGroup("");
            patientProfile.setEmergencyContactName("");
            patientProfile.setEmergencyContactNumber("");
            patientProfile.setAbhaLinked(false);

            patientProfileRepo.save(patientProfile);

            System.out.println("Created new patient with ID: " + patientId);
        } else {
            Map<String, Object> existingPatient = userRepo.findPatientByMobile(body.mobile());
            if (existingPatient == null || !existingPatient.containsKey("id")) {
                return new EncryptedResponse(Map.of(
                        "success", false,
                        "message", "Patient not found"));
            }
            patientId = ((Number) existingPatient.get("id")).longValue();
            Object firstName = existingPatient.get("firstName");
            Object lastName = existingPatient.get("lastName");
            patientName = (firstName != null ? firstName.toString() : "") + " " +
                    (lastName != null ? lastName.toString() : "");
            System.out.println("Found existing patient with ID: " + patientId);
        }

        User doctor = userRepo.findById(body.doctorId())
                .orElseThrow(() -> new RuntimeException("Doctor not found"));

        if (doctor.getTenant() == null || !doctor.getTenant().getId().equals(body.tenantId())) {
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "message", "Doctor does not belong to this facility"));
        }

        Appointment appointment = new Appointment();
        appointment.setPatientId(patientId);
        appointment.setDoctorId(body.doctorId());
        appointment.setTenantId(body.tenantId());
        appointment.setBranchId(doctor.getBranch() != null ? doctor.getBranch().getId() : null);
        appointment.setCreatedBy(patientId);
        appointment.setCreatedAt(LocalDateTime.now());
        appointment.setUpdatedAt(LocalDateTime.now());
        appointment.setAppointmentDate(LocalDate.parse(body.appointmentDate()));

        if (body.appointmentTime() != null && !body.appointmentTime().isEmpty()) {
            appointment.setAppointmentTime(java.time.LocalTime.parse(body.appointmentTime()));
        }

        appointment = appointmentRepository.save(appointment);

        System.out.println("Appointment created with ID: " + appointment.getId());
        if (!Set.of("staging", "local").contains(this.environment.toLowerCase())) {
            try {
                String doctorName = (doctor.getFirstName() != null ? doctor.getFirstName() : "") + " " +
                        (doctor.getLastName() != null ? doctor.getLastName() : "");
                String tenantName = tenant.getName() != null ? tenant.getName() : "Our Clinic";

                twilioService.sendAppointmentBookingNotification(
                        body.mobile(),
                        doctorName.trim(),
                        appointment.getAppointmentDate(),
                        appointment.getAppointmentTime(),
                        tenantName);
            } catch (Exception e) {
                System.err.println("WhatsApp notification failed: " + e.getMessage());
            }
        }

        return new EncryptedResponse(Map.of(
                "success", true,
                "data", appointment,
                "message", "Appointment booked successfully"));
    }

    /**
     * Helper method to generate time slots
     */
    private List<String> generateTimeSlots(String startTime, String endTime, int slotDuration) {
        List<String> slots = new ArrayList<>();

        try {
            java.time.LocalTime start = java.time.LocalTime.parse(startTime);
            java.time.LocalTime end = java.time.LocalTime.parse(endTime);

            while (start.isBefore(end)) {
                slots.add(start.toString());
                start = start.plusMinutes(slotDuration);
            }
        } catch (Exception e) {
            System.err.println("Error generating time slots: " + e.getMessage());
        }

        return slots;
    }

    public record DecryptPdfLinkRequest(
            String encryptedData) {
    }

    @PostMapping("/decrypt-pdf-link")
    public EncryptedResponse decryptPdfLink(
            @Valid @RequestBody EncryptedRequest req,
            HttpServletRequest request) throws Exception {
        try {
            var body = Json.deserialize(DecryptPdfLinkRequest.class, req.data());

            if (body.encryptedData() == null || body.encryptedData().isEmpty()) {
                return new EncryptedResponse(Map.of(
                        "success", false,
                        "message", "Encrypted data is required"));
            }

            // Step 1: Decrypt the data
            String decrypted = EncryptionUtil.decrypt(body.encryptedData());
            String[] parts = decrypted.split("\\|");

            if (parts.length != 3) {
                return new EncryptedResponse(Map.of(
                        "success", false,
                        "message", "Invalid encrypted data"));
            }

            Long appointmentId = Long.parseLong(parts[2]);

            // Step 2: Call UserController's getAppointmentDetails directly with
            // appointmentId
            return userController.getAppointmentDetails(appointmentId, request, decrypted);

        } catch (Exception e) {
            e.printStackTrace();
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "message", "Failed to load PDF: " + e.getMessage()));
        }
    }

}